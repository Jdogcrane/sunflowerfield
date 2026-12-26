import * as THREE from 'three';

/**
 * Cohesive volumetric cumulus clouds using additive Gaussian mass fields
 * sculpted with multi-octave FBM cauliflower erosion and directional backlit
 * silver-white / warm-amber sunset rims (zero isolated bubble artifacts!).
 */
export function createClouds() {
  const uniforms = {
    uTime: { value: 0 },
    uSunPos: { value: new THREE.Vector2(0.50, 0.59) },
  };

  const geo = new THREE.PlaneGeometry(2, 2);
  const mat = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.999, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      varying vec2 vUv;
      uniform float uTime;
      uniform vec2 uSunPos;

      float hash21(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 34.5);
        return fract(p.x * p.y);
      }

      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.52;
        mat2 m = mat2(0.80, 0.60, -0.60, 0.80);
        for (int i = 0; i < 6; i++) {
          v += a * vnoise(p);
          p = m * p * 2.05 + vec2(2.7, 4.9);
          a *= 0.49;
        }
        return v;
      }

      // Soft additive Gaussian mass lobe so neighboring puffs fuse seamlessly into billowing banks
      float mass(vec2 uv, vec2 c, vec2 r) {
        vec2 d = (uv - c) / r;
        return exp(-dot(d, d) * 1.35);
      }

      float cloudDensity(vec2 uv, float drift) {
        vec2 np = vec2((uv.x - drift) * 6.5, uv.y * 11.8);
        float n1 = fbm(np);
        float n2 = fbm(np * 2.25 + vec2(4.7, 1.9));
        vec2 uw = uv + vec2((n1 - 0.5) * 0.068 + (n2 - 0.5) * 0.024, (n1 - 0.5) * 0.036 + (n2 - 0.5) * 0.014);

        float d = 0.0;

        // ── LEFT COHESIVE CUMULUS BANK (matches reference x=0..0.30, y=0.58..0.82) ──
        d += mass(uw, vec2(0.04, 0.720), vec2(0.115, 0.070)) * 1.15;
        d += mass(uw, vec2(0.125, 0.708), vec2(0.088, 0.058)) * 0.96;
        d += mass(uw, vec2(0.185, 0.675), vec2(0.078, 0.046)) * 0.82;
        d += mass(uw, vec2(0.015, 0.788), vec2(0.095, 0.052)) * 0.84;
        d += mass(uw, vec2(0.075, 0.648), vec2(0.118, 0.044)) * 0.94;
        d += mass(uw, vec2(0.085, 0.608), vec2(0.122, 0.036)) * 0.74;

        // ── RIGHT COHESIVE CUMULUS BANK (iconic silver-lined billow facing left/sunset) ──
        d += mass(uw, vec2(0.865, 0.836), vec2(0.108, 0.060)) * 1.05;
        d += mass(uw, vec2(0.950, 0.778), vec2(0.118, 0.072)) * 1.18;
        d += mass(uw, vec2(0.818, 0.768), vec2(0.088, 0.052)) * 0.90;
        d += mass(uw, vec2(0.910, 0.710), vec2(0.115, 0.050)) * 1.02;
        d += mass(uw, vec2(0.810, 0.680), vec2(0.082, 0.040)) * 0.76;
        d += mass(uw, vec2(0.950, 0.644), vec2(0.090, 0.038)) * 0.72;
        d += mass(uw, vec2(0.875, 0.625), vec2(0.068, 0.026)) * 0.58;

        // ── HIGH WISPY ACCENTS ──
        d += mass(uw, vec2(0.36, 0.850), vec2(0.115, 0.018)) * 0.44;
        d += mass(uw, vec2(0.60, 0.846), vec2(0.095, 0.016)) * 0.40;
        d += mass(uw, vec2(0.22, 0.880), vec2(0.100, 0.018)) * 0.42;

        // Sculpt billowing painterly bumps while keeping every bank ONE seamless cloud mass
        float billow = d + (n1 - 0.5) * 0.58 + (n2 - 0.5) * 0.28;
        float alpha = smoothstep(0.26, 1.08, billow);
        alpha *= smoothstep(0.580, 0.618, uv.y);
        return alpha;
      }

      void main() {
        vec2 uv = vUv;
        float drift = sin(uTime * 0.015) * 0.012;

        float dens = cloudDensity(uv, drift);
        if (dens < 0.008) discard;

        vec2 toSun = normalize(uSunPos - uv);
        float dSun  = cloudDensity(uv + toSun * vec2(0.020, 0.014), drift);
        float dSide = cloudDensity(uv + vec2(toSun.x * 0.028, 0.008), drift);
        float dUp   = cloudDensity(uv + vec2(0.0, 0.024), drift);

        float rim = clamp((dens - dSun) * 1.32 + (dens - dSide) * 0.48, 0.0, 1.0);
        float edgeGlow = smoothstep(0.04, 0.52, dens) * (1.0 - smoothstep(0.50, 0.96, dens));
        float topRim = clamp((dens - dUp) * 0.85, 0.0, 1.0);

        float lowFactor = 1.0 - smoothstep(0.60, 0.86, uv.y);

        vec3 colDeepPlum  = vec3(0.24, 0.17, 0.31);
        vec3 colMidMauve  = vec3(0.45, 0.28, 0.40);
        vec3 colWarmBelly = vec3(0.68, 0.39, 0.42);

        float innerBump = fbm(vec2((uv.x - drift) * 12.0, uv.y * 20.0));
        vec3 body = mix(colDeepPlum, colMidMauve, clamp(lowFactor * 0.80 + (1.0 - dens) * 0.42 + (innerBump - 0.5) * 0.42, 0.0, 1.0));
        body = mix(body, colWarmBelly, lowFactor * smoothstep(0.32, 0.92, 1.0 - dSun) * 0.72);

        float sunProx = exp(-length((uv - uSunPos) * vec2(1.4, 2.3)) * 2.2);
        vec3 colSilver = vec3(0.88, 0.76, 0.82);
        vec3 colPeach  = vec3(0.98, 0.75, 0.60);
        vec3 rimCol = mix(colSilver, colPeach, clamp(lowFactor * 0.62 + sunProx * 0.55, 0.0, 1.0));

        float rimAmt = clamp(rim * 0.86 + edgeGlow * 0.16 + topRim * 0.20, 0.0, 1.0);
        float rightBoost = smoothstep(0.70, 0.86, uv.x) * smoothstep(0.68, 0.88, uv.y);
        rimAmt *= mix(0.84, 1.22, rightBoost);

        vec3 col = mix(body, rimCol, rimAmt * 0.74);
        // Subtle canvas brush grain inside clouds
        col += (hash21(gl_FragCoord.xy) - 0.5) * 0.026;

        float alpha = smoothstep(0.06, 0.78, dens) * mix(0.76, 0.96, lowFactor * 0.25 + smoothstep(0.20, 0.82, dens) * 0.75);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -90;

  return {
    mesh,
    uniforms,
    update(time) {
      uniforms.uTime.value = time;
    },
  };
}
