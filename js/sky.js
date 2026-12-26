import * as THREE from 'three';

/**
 * Custom GLSL twilight-sunset sky shader:
 * - Deep midnight-purple zenith with crisp varied twinkling stars
 * - Bruised violet & dusky magenta mid-sky with delicate high wispy clouds
 * - Wide glowing amber-rose sunset band along the horizon center
 * - Soft feathered blend below horizon (zero sharp seam behind hills)
 */
export function createSky() {
  const skyUniforms = {
    uTime: { value: 0 },
    uResolution: { value: new THREE.Vector2(756, 1344) },
    uHorizonV: { value: 0.594 },
    uSunX: { value: 0.495 },
  };

  const skyGeo = new THREE.PlaneGeometry(2, 2);
  const skyMat = new THREE.ShaderMaterial({
    uniforms: skyUniforms,
    depthWrite: false,
    depthTest: false,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.9999, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      varying vec2 vUv;
      uniform float uTime;
      uniform float uHorizonV;
      uniform float uSunX;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float noise(vec2 p) {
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
        float a = 0.5;
        mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p = rot * p * 2.02 + vec2(1.7, 9.2);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec2 uv = vUv;
        float h = uv.y;
        float t = clamp((h - uHorizonV) / (1.0 - uHorizonV), 0.0, 1.0);

        // Twilight gradient sampled from reference image
        vec3 colHorizonAmber = vec3(0.95, 0.69, 0.45);
        vec3 colRose         = vec3(0.68, 0.36, 0.44);
        vec3 colMagenta      = vec3(0.36, 0.22, 0.39);
        vec3 colViolet       = vec3(0.18, 0.14, 0.30);
        vec3 colZenith       = vec3(0.098, 0.078, 0.205);

        vec3 sky = mix(colHorizonAmber, colRose, smoothstep(0.0, 0.15, t));
        sky = mix(sky, colMagenta, smoothstep(0.09, 0.37, t));
        sky = mix(sky, colViolet, smoothstep(0.33, 0.65, t));
        sky = mix(sky, colZenith, smoothstep(0.60, 0.96, t));

        // Atmospheric corner vignette darkening
        float edgeDark = smoothstep(0.18, 0.60, abs(uv.x - 0.5));
        sky *= mix(1.0, 0.82, edgeDark * smoothstep(0.08, 0.72, t));

        // Warm amber-peach sun glow nestled right in the mountain gap
        float dx = (uv.x - uSunX) * 1.1;
        float dy = (h - (uHorizonV + 0.008)) * 7.8;
        float sunGlowWide = exp(-(dx * dx * 4.2 + dy * dy * 1.9));
        float sx = (uv.x - uSunX);
        float sy = (h - (uHorizonV + 0.005));
        float sunGlowCore = exp(-(sx * sx * 30.0 + sy * sy * 320.0));
        sky += vec3(0.90, 0.49, 0.30) * sunGlowWide * 0.44;
        sky += vec3(1.0, 0.84, 0.58) * sunGlowCore * 0.56;

        // Horizontal rose-amber sunset cloud ribbons near horizon
        float streakCoord = (h - uHorizonV) * 42.0;
        float streaks = fbm(vec2(uv.x * 5.8 + uTime * 0.003, streakCoord));
        float streakBand = smoothstep(0.0, 0.05, t) * (1.0 - smoothstep(0.05, 0.28, t));
        sky = mix(sky, vec3(0.76, 0.42, 0.43), streaks * streakBand * 0.38);

        // Soft painterly upper wispy violet streaks (adds depth to dark zenith sky)
        float wispN = fbm(vec2(uv.x * 5.0 - 0.3 + uTime * 0.002, (uv.y - 0.78) * 15.0));
        float wispMask = smoothstep(0.45, 0.73, wispN) * smoothstep(0.72, 0.83, uv.y) * (1.0 - smoothstep(0.91, 0.99, uv.y));
        sky = mix(sky, vec3(0.26, 0.175, 0.35), wispMask * 0.54);
        // Subtle warm lilac underside on upper streaks
        float wispUnder = smoothstep(0.48, 0.70, fbm(vec2(uv.x * 5.0 - 0.3 + uTime * 0.002, (uv.y - 0.78) * 15.0 + 0.22)));
        sky += vec3(0.20, 0.11, 0.16) * max(wispUnder - wispMask, 0.0) * smoothstep(0.73, 0.82, uv.y) * (1.0 - smoothstep(0.90, 0.99, uv.y));

        // Seamless soft transition below horizon
        float below = smoothstep(uHorizonV + 0.015, uHorizonV - 0.12, h);
        sky = mix(sky, vec3(0.24, 0.17, 0.22), below);

        // Crisp twinkling stars with delicate varied sizes & lavender/warm tints
        float starMask = smoothstep(0.68, 0.84, h);
        if (starMask > 0.001) {
          for (int g = 0; g < 2; g++) {
            float scale = (g == 0) ? 32.0 : 58.0;
            vec2 st = vec2(uv.x * scale * 0.5625, uv.y * scale);
            vec2 id = floor(st);
            vec2 f = fract(st) - 0.5;
            float rnd = hash21(id + float(g) * 23.17);
            float threshold = (g == 0) ? 0.89 : 0.94;
            if (rnd > threshold) {
              vec2 offset = (vec2(hash21(id + 3.1), hash21(id + 7.4)) - 0.5) * 0.68;
              float d = length(f - offset);
              float twinkle = 0.65 + 0.35 * sin(uTime * (1.1 + fract(rnd * 37.0) * 1.9) + rnd * 62.8);
              float size = (g == 0) ? 0.068 : 0.052;
              float s = smoothstep(size, 0.0, d) * twinkle * starMask;
              vec3 starCol = mix(vec3(0.84, 0.80, 1.0), vec3(1.0, 0.92, 0.80), fract(rnd * 13.7));
              sky += starCol * s * ((g == 0) ? 0.82 : 0.56);
            }
          }
        }

        // Subtle painter's grain across sky gradient
        float grain = (hash21(gl_FragCoord.xy + fract(uTime * 0.07)) - 0.5) * 0.018;
        sky += grain;

        gl_FragColor = vec4(sky, 1.0);
      }
    `,
  });

  const mesh = new THREE.Mesh(skyGeo, skyMat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -100;

  return {
    mesh,
    uniforms: skyUniforms,
    update(time) {
      skyUniforms.uTime.value = time;
    },
  };
}
