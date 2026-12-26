import * as THREE from 'three';

function createGlowSpriteTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const cx = size / 2;
  const cy = size / 2;

  const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, cx);
  grad.addColorStop(0.0, 'rgba(255, 253, 228, 1.0)');
  grad.addColorStop(0.14, 'rgba(255, 234, 152, 0.94)');
  grad.addColorStop(0.42, 'rgba(244, 194, 92, 0.36)');
  grad.addColorStop(0.75, 'rgba(220, 154, 58, 0.09)');
  grad.addColorStop(1.0, 'rgba(220, 154, 58, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Drifting golden fireflies woven tightly around the hero sunflower stems
 * (with soft luminous magic mist pools rising through the meadow), plus
 * an on-demand burst of golden pollen motes when a sunflower is picked.
 */
export function createParticles() {
  const group = new THREE.Group();
  const spriteTex = createGlowSpriteTexture();
  const rng = mulberry32(77331);

  /* ── 1) Ambient drifting fireflies (concentrated glow clusters matching reference!) ── */
  const flyCount = 135;
  const flyBasePos = new Float32Array(flyCount * 3);
  const flyPos = new Float32Array(flyCount * 3);
  const flyPhase = new Float32Array(flyCount);
  const flySpeed = new Float32Array(flyCount);
  const flySize = new Float32Array(flyCount);

  for (let i = 0; i < flyCount; i++) {
    let x, y, z, sz;
    if (i < 42) {
      // Magical concentrated golden sparkle swirl rising around the left-center hero stems
      x = -0.35 + (rng() - 0.5) * 0.95;
      y = 0.65 + rng() * 1.45;
      z = 2.85 + (rng() - 0.5) * 0.9;
      sz = 14 + rng() * 28;
    } else if (i < 98) {
      // Scattered lush fireflies floating around all hero blooms & grass tips
      x = (rng() * 2 - 1) * 1.95;
      y = 0.40 + rng() * 2.05;
      z = 2.25 + rng() * 1.85;
      sz = 12 + rng() * 26;
    } else {
      // Softer distant drifting golden motes over the rolling hills
      x = (rng() * 2 - 1) * 4.5;
      y = 1.15 + rng() * 2.55;
      z = -4.0 + rng() * 6.0;
      sz = 9 + rng() * 14;
    }

    flyBasePos[i * 3 + 0] = x;
    flyBasePos[i * 3 + 1] = y;
    flyBasePos[i * 3 + 2] = z;
    flyPos[i * 3 + 0] = x;
    flyPos[i * 3 + 1] = y;
    flyPos[i * 3 + 2] = z;

    flyPhase[i] = rng() * Math.PI * 2;
    flySpeed[i] = 0.50 + rng() * 0.85;
    flySize[i] = sz;
  }

  const flyGeo = new THREE.BufferGeometry();
  flyGeo.setAttribute('position', new THREE.BufferAttribute(flyPos, 3));
  flyGeo.setAttribute('aSize', new THREE.BufferAttribute(flySize, 1));
  flyGeo.setAttribute('aPhase', new THREE.BufferAttribute(flyPhase, 1));

  const flyUniforms = {
    uTime: { value: 0 },
    uMap: { value: spriteTex },
    uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
  };

  const flyMat = new THREE.ShaderMaterial({
    uniforms: flyUniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      attribute float aSize;
      attribute float aPhase;
      uniform float uTime;
      uniform float uPixelRatio;
      varying float vAlpha;

      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vAlpha = 0.32 + 0.68 * pow(0.5 + 0.5 * sin(uTime * 1.45 + aPhase), 1.5);
        gl_PointSize = aSize * uPixelRatio * (4.2 / max(1.0, -mv.z));
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      uniform sampler2D uMap;
      varying float vAlpha;
      void main() {
        vec4 t = texture2D(uMap, gl_PointCoord);
        if (t.a < 0.01) discard;
        gl_FragColor = vec4(t.rgb, t.a * vAlpha * 0.94);
      }
    `,
  });

  const fireflies = new THREE.Points(flyGeo, flyMat);
  fireflies.renderOrder = 5;
  group.add(fireflies);

  /* ── 2) Soft warm golden mist glow behind hero stems (subtle atmospheric fairy light!) ── */
  const mistMat = new THREE.MeshBasicMaterial({
    map: spriteTex,
    color: new THREE.Color(0xf6cf7c),
    transparent: true,
    opacity: 0.09,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const mistLeft = new THREE.Mesh(new THREE.PlaneGeometry(1.65, 1.9), mistMat);
  mistLeft.position.set(-0.32, 1.25, 2.75);
  mistLeft.renderOrder = 4;
  group.add(mistLeft);

  const mistRight = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.4), mistMat);
  mistRight.position.set(1.05, 1.10, 2.78);
  mistRight.renderOrder = 4;
  group.add(mistRight);

  /* ── 3) Pick burst golden pollen motes ── */
  const pollenMax = 52;
  const pollenPos = new Float32Array(pollenMax * 3);
  const pollenVel = new Float32Array(pollenMax * 3);
  const pollenLife = new Float32Array(pollenMax);
  const pollenSize = new Float32Array(pollenMax);

  const pollenGeo = new THREE.BufferGeometry();
  pollenGeo.setAttribute('position', new THREE.BufferAttribute(pollenPos, 3));
  pollenGeo.setAttribute('aLife', new THREE.BufferAttribute(pollenLife, 1));
  pollenGeo.setAttribute('aSize', new THREE.BufferAttribute(pollenSize, 1));

  const pollenUniforms = {
    uMap: { value: spriteTex },
    uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
  };

  const pollenMat = new THREE.ShaderMaterial({
    uniforms: pollenUniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      attribute float aLife;
      attribute float aSize;
      uniform float uPixelRatio;
      varying float vLife;
      void main() {
        vLife = aLife;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aSize * uPixelRatio * (4.0 / max(1.0, -mv.z)) * smoothstep(0.0, 0.25, aLife);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      uniform sampler2D uMap;
      varying float vLife;
      void main() {
        if (vLife <= 0.005) discard;
        vec4 t = texture2D(uMap, gl_PointCoord);
        gl_FragColor = vec4(t.rgb * vec3(1.0, 0.92, 0.65), t.a * vLife * 0.96);
      }
    `,
  });

  const pollenPoints = new THREE.Points(pollenGeo, pollenMat);
  pollenPoints.frustumCulled = false;
  pollenPoints.renderOrder = 6;
  group.add(pollenPoints);

  function emitPollenBurst(worldOrigin) {
    for (let i = 0; i < pollenMax; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 0.25 + Math.random() * 0.95;
      pollenPos[i * 3 + 0] = worldOrigin.x + (Math.random() - 0.5) * 0.45;
      pollenPos[i * 3 + 1] = worldOrigin.y + (Math.random() - 0.5) * 0.35;
      pollenPos[i * 3 + 2] = worldOrigin.z + (Math.random() - 0.5) * 0.25;

      pollenVel[i * 3 + 0] = Math.cos(ang) * spd * 0.68;
      pollenVel[i * 3 + 1] = 0.42 + Math.random() * 0.82;
      pollenVel[i * 3 + 2] = Math.sin(ang) * spd * 0.42;

      pollenLife[i] = 0.65 + Math.random() * 0.35;
      pollenSize[i] = 14 + Math.random() * 24;
    }
    pollenGeo.attributes.position.needsUpdate = true;
    pollenGeo.attributes.aLife.needsUpdate = true;
    pollenGeo.attributes.aSize.needsUpdate = true;
  }

  function setPixelRatio(dpr) {
    flyUniforms.uPixelRatio.value = dpr;
    pollenUniforms.uPixelRatio.value = dpr;
  }

  function update(time, dt) {
    flyUniforms.uTime.value = time;
    const pAttr = flyGeo.attributes.position;
    for (let i = 0; i < flyCount; i++) {
      const ph = flyPhase[i];
      const sp = flySpeed[i];
      pAttr.array[i * 3 + 0] = flyBasePos[i * 3 + 0] + Math.sin(time * sp * 0.42 + ph) * 0.14;
      pAttr.array[i * 3 + 1] = flyBasePos[i * 3 + 1] + Math.cos(time * sp * 0.55 + ph * 1.4) * 0.12;
      pAttr.array[i * 3 + 2] = flyBasePos[i * 3 + 2] + Math.sin(time * sp * 0.31 + ph * 0.8) * 0.08;
    }
    pAttr.needsUpdate = true;

    let anyAlive = false;
    for (let i = 0; i < pollenMax; i++) {
      if (pollenLife[i] > 0) {
        anyAlive = true;
        pollenLife[i] = Math.max(0, pollenLife[i] - dt * 0.48);
        pollenVel[i * 3 + 0] *= 1 - dt * 0.85;
        pollenVel[i * 3 + 1] *= 1 - dt * 0.65;
        pollenVel[i * 3 + 2] *= 1 - dt * 0.85;
        pollenPos[i * 3 + 0] += pollenVel[i * 3 + 0] * dt;
        pollenPos[i * 3 + 1] += pollenVel[i * 3 + 1] * dt;
        pollenPos[i * 3 + 2] += pollenVel[i * 3 + 2] * dt;
      }
    }
    if (anyAlive) {
      pollenGeo.attributes.position.needsUpdate = true;
      pollenGeo.attributes.aLife.needsUpdate = true;
    }
  }

  return {
    group,
    emitPollenBurst,
    setPixelRatio,
    update,
  };
}
