import * as THREE from 'three';

/* ───────────────────────────────────────────────────────────────────────────
 * Procedural painterly textures (hero petals, Fibonacci disc, leaves, LOD1..3)
 * ─────────────────────────────────────────────────────────────────────────── */

function createPetalTexture() {
  const w = 128;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(w * 0.5, h * 0.99);
  ctx.bezierCurveTo(w * 0.12, h * 0.78, w * 0.08, h * 0.35, w * 0.5, h * 0.03);
  ctx.bezierCurveTo(w * 0.92, h * 0.35, w * 0.88, h * 0.78, w * 0.5, h * 0.99);
  ctx.closePath();
  ctx.clip();

  // Warm painterly amber-to-golden-cream gradient (matches glowing sunset petals in reference!)
  const grad = ctx.createLinearGradient(0, h, 0, 0);
  grad.addColorStop(0.0, '#6c3208');
  grad.addColorStop(0.18, '#a65512');
  grad.addColorStop(0.46, '#d68c22');
  grad.addColorStop(0.76, '#f0bc48');
  grad.addColorStop(1.0, '#ffe28c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  const sideGrad = ctx.createLinearGradient(0, 0, w, 0);
  sideGrad.addColorStop(0.0, 'rgba(92, 40, 8, 0.44)');
  sideGrad.addColorStop(0.28, 'rgba(255, 224, 130, 0.10)');
  sideGrad.addColorStop(0.50, 'rgba(255, 240, 178, 0.24)');
  sideGrad.addColorStop(0.72, 'rgba(255, 224, 130, 0.10)');
  sideGrad.addColorStop(1.0, 'rgba(92, 40, 8, 0.44)');
  ctx.fillStyle = sideGrad;
  ctx.fillRect(0, 0, w, h);

  // Delicate brush veins for hand-painted organic feel
  for (let i = -5; i <= 5; i++) {
    ctx.beginPath();
    ctx.moveTo(w * 0.5 + i * 4.0, h * 0.99);
    ctx.quadraticCurveTo(w * 0.5 + i * 9.0, h * 0.48, w * 0.5 + i * 2.0, h * 0.04);
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(92, 42, 8, 0.28)' : 'rgba(255, 232, 160, 0.26)';
    ctx.lineWidth = i === 0 ? 2.2 : 1.1;
    ctx.stroke();
  }

  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createDiscTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const cx = size / 2;
  const cy = size / 2;
  const R = size * 0.49;

  ctx.clearRect(0, 0, size, size);

  const rad = ctx.createRadialGradient(cx, cy, R * 0.05, cx, cy, R);
  rad.addColorStop(0.0, '#1a0c05');
  rad.addColorStop(0.45, '#2b1509');
  rad.addColorStop(0.70, '#4c250e');
  rad.addColorStop(0.85, '#7a4016');
  rad.addColorStop(0.95, '#ad6824');
  rad.addColorStop(1.0, '#5e3010');
  ctx.fillStyle = rad;
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.fill();

  const golden = Math.PI * (3 - Math.sqrt(5));
  const count = 480;
  for (let i = 0; i < count; i++) {
    const t = i / count;
    const r = Math.sqrt(t) * (R * 0.94);
    const theta = i * golden;
    const x = cx + Math.cos(theta) * r;
    const y = cy + Math.sin(theta) * r;
    const dotR = 1.5 + t * 2.1;

    ctx.beginPath();
    ctx.arc(x, y, dotR, 0, Math.PI * 2);
    if (t > 0.78) {
      ctx.fillStyle = i % 3 === 0 ? 'rgba(228, 162, 60, 0.74)' : 'rgba(136, 74, 22, 0.78)';
    } else if (t > 0.45) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(84, 42, 16, 0.68)' : 'rgba(26, 11, 5, 0.76)';
    } else {
      ctx.fillStyle = i % 3 === 0 ? 'rgba(58, 30, 12, 0.56)' : 'rgba(16, 7, 3, 0.80)';
    }
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createLeafTexture() {
  const w = 128;
  const h = 192;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(w * 0.5, h * 0.96);
  ctx.bezierCurveTo(w * 0.05, h * 0.80, w * 0.05, h * 0.36, w * 0.5, h * 0.04);
  ctx.bezierCurveTo(w * 0.95, h * 0.36, w * 0.95, h * 0.80, w * 0.5, h * 0.96);
  ctx.closePath();
  ctx.clip();

  const grad = ctx.createLinearGradient(0, h, w * 0.4, 0);
  grad.addColorStop(0.0, '#182419');
  grad.addColorStop(0.45, '#2b3b25');
  grad.addColorStop(0.78, '#4a5a34');
  grad.addColorStop(1.0, '#6c7742');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(138, 148, 92, 0.55)';
  ctx.lineWidth = 3.0;
  ctx.beginPath();
  ctx.moveTo(w * 0.5, h * 0.96);
  ctx.quadraticCurveTo(w * 0.48, h * 0.5, w * 0.5, h * 0.06);
  ctx.stroke();

  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(120, 130, 80, 0.38)';
  for (let i = 1; i <= 5; i++) {
    const y0 = h * (0.86 - i * 0.13);
    const y1 = y0 - h * 0.12;
    const span = w * (0.42 - Math.abs(i - 2.6) * 0.06);
    ctx.beginPath();
    ctx.moveTo(w * 0.5, y0);
    ctx.quadraticCurveTo(w * 0.5 - span * 0.55, y0 - 8, w * 0.5 - span, y1);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(w * 0.5, y0);
    ctx.quadraticCurveTo(w * 0.5 + span * 0.55, y0 - 8, w * 0.5 + span, y1);
    ctx.stroke();
  }

  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * LOD 1 Texture (near-mid field): Full lush sunflower bloom **with stem & dark olive leaves**
 * so mid-field flowers look organically planted in foliage instead of floating discs!
 */
function createLOD1PlantTexture() {
  const w = 256;
  const h = 384;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  const cx = w / 2;
  const cy = w * 0.46;

  // Stem extending down to bottom edge
  const stemGrad = ctx.createLinearGradient(cx - 10, cy, cx + 10, cy);
  stemGrad.addColorStop(0.0, '#182419');
  stemGrad.addColorStop(0.5, '#314429');
  stemGrad.addColorStop(1.0, '#5a683a');
  ctx.strokeStyle = stemGrad;
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, cy + 16);
  ctx.quadraticCurveTo(cx + 8, h * 0.72, cx - 2, h);
  ctx.stroke();

  // Left & right foliage leaves tucked beneath blossom
  const drawLeaf = (ox, oy, ang, sx, sy) => {
    ctx.save();
    ctx.translate(ox, oy);
    ctx.rotate(ang);
    ctx.scale(sx, sy);
    const lg = ctx.createLinearGradient(0, 0, 0, -90);
    lg.addColorStop(0.0, '#162116');
    lg.addColorStop(0.6, '#2e4026');
    lg.addColorStop(1.0, '#5c6b39');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-40, -18, -36, -68, 0, -92);
    ctx.bezierCurveTo(36, -68, 40, -18, 0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };
  drawLeaf(cx + 2, h * 0.72, -1.08, 1.0, 1.05);
  drawLeaf(cx + 2, h * 0.78, 1.12, 0.92, 0.95);
  drawLeaf(cx - 2, h * 0.92, -0.78, 0.95, 0.85);
  drawLeaf(cx + 4, h * 0.94, 0.74, 0.90, 0.85);

  // Double-ring painterly golden petals
  const drawPetalRing = (count, offset, innerR, outerR, halfW, colBase, colTip) => {
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + offset;
      const jitter = Math.sin(i * 12.7) * 0.04;
      const len = outerR * (0.94 + Math.cos(i * 7.3) * 0.08);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(ang + jitter);
      const grad = ctx.createLinearGradient(0, -innerR, 0, -len);
      grad.addColorStop(0.0, colBase);
      grad.addColorStop(0.55, colTip);
      grad.addColorStop(1.0, '#f5d67c');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, -innerR);
      ctx.bezierCurveTo(-halfW * 1.15, -(innerR + len) * 0.45, -halfW * 0.85, -len * 0.82, 0, -len);
      ctx.bezierCurveTo(halfW * 0.85, -len * 0.82, halfW * 1.15, -(innerR + len) * 0.45, 0, -innerR);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  };

  drawPetalRing(17, 0.0, w * 0.16, w * 0.46, w * 0.068, '#8a440e', '#c98524');
  drawPetalRing(15, Math.PI / 15, w * 0.15, w * 0.42, w * 0.058, '#a85a14', '#e8af42');

  // Seed disc
  const R = w * 0.21;
  const discGrad = ctx.createRadialGradient(cx, cy, R * 0.06, cx, cy, R);
  discGrad.addColorStop(0.0, '#190c05');
  discGrad.addColorStop(0.55, '#33190a');
  discGrad.addColorStop(0.84, '#6e3814');
  discGrad.addColorStop(1.0, '#a46424');
  ctx.fillStyle = discGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.fill();

  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < 110; i++) {
    const t = i / 110;
    const r = Math.sqrt(t) * (R * 0.9);
    const th = i * golden;
    ctx.fillStyle = t > 0.72 ? 'rgba(208, 142, 48, 0.65)' : 'rgba(20, 9, 4, 0.72)';
    ctx.beginPath();
    ctx.arc(cx + Math.cos(th) * r, cy + Math.sin(th) * r, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * LOD 2 & LOD 3 Texture: Soft glowing sunflower cluster blossom for mid-far & horizon hills
 */
function createLODBloomTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const cx = size / 2;
  const cy = size / 2;
  ctx.clearRect(0, 0, size, size);

  // Subtle dark mossy foliage halo underneath distant blossom so hills look lush, never sparse
  const bed = ctx.createRadialGradient(cx, cy + 8, 10, cx, cy + 8, size * 0.48);
  bed.addColorStop(0.0, 'rgba(64, 62, 34, 0.55)');
  bed.addColorStop(0.7, 'rgba(42, 46, 28, 0.30)');
  bed.addColorStop(1.0, 'rgba(42, 46, 28, 0.0)');
  ctx.fillStyle = bed;
  ctx.beginPath();
  ctx.arc(cx, cy + 8, size * 0.48, 0, Math.PI * 2);
  ctx.fill();

  const count = 14;
  for (let i = 0; i < count; i++) {
    const ang = (i / count) * Math.PI * 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(ang);
    const g = ctx.createLinearGradient(0, -10, 0, -size * 0.40);
    g.addColorStop(0.0, '#9a5214');
    g.addColorStop(0.65, '#dfa43a');
    g.addColorStop(1.0, '#f7d87c');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, -size * 0.25, size * 0.068, size * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const dGrad = ctx.createRadialGradient(cx, cy, 2, cx, cy, size * 0.16);
  dGrad.addColorStop(0.0, '#221107');
  dGrad.addColorStop(0.75, '#4d2710');
  dGrad.addColorStop(1.0, '#985c22');
  ctx.fillStyle = dGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.16, 0, Math.PI * 2);
  ctx.fill();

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

function createDomedDiscGeo(radius = 0.30, domeHeight = 0.10, rings = 5, segs = 28) {
  const positions = [];
  const uvs = [];
  const indices = [];

  positions.push(0, 0, domeHeight);
  uvs.push(0.5, 0.5);

  for (let r = 1; r <= rings; r++) {
    const frac = r / rings;
    const rad = radius * frac;
    const z = Math.cos(frac * Math.PI * 0.5) * domeHeight;
    for (let s = 0; s <= segs; s++) {
      const ang = (s / segs) * Math.PI * 2;
      const x = Math.cos(ang) * rad;
      const y = Math.sin(ang) * rad;
      positions.push(x, y, z);
      uvs.push(0.5 + x / (radius * 2), 0.5 + y / (radius * 2));
    }
  }

  const stride = segs + 1;
  for (let s = 0; s < segs; s++) indices.push(0, 1 + s, 1 + s + 1);
  for (let r = 1; r < rings; r++) {
    const rowA = 1 + (r - 1) * stride;
    const rowB = 1 + r * stride;
    for (let s = 0; s < segs; s++) {
      indices.push(rowA + s, rowB + s, rowA + s + 1);
      indices.push(rowA + s + 1, rowB + s, rowB + s + 1);
    }
  }

  const domeGeo = new THREE.BufferGeometry();
  domeGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  domeGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  domeGeo.setIndex(indices);
  domeGeo.computeVertexNormals();
  return domeGeo;
}

function createCurvedPetalGeo(length = 0.50, width = 0.22, cup = 0.036, droop = 0.08) {
  const geo = new THREE.PlaneGeometry(width, length, 5, 8);
  geo.translate(0, length * 0.5, 0);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const t = y / length;
    const xn = x / (width * 0.5);
    const z = Math.sin(t * Math.PI) * 0.036 - t * t * droop + (1.0 - xn * xn) * cup * (1.0 - t * 0.4);
    pos.setZ(i, z);
  }
  geo.computeVertexNormals();
  return geo;
}

function createCurvedLeafGeo(length = 0.66, width = 0.40) {
  const geo = new THREE.PlaneGeometry(width, length, 4, 6);
  geo.translate(0, length * 0.5, 0);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const t = y / length;
    const xn = x / (width * 0.5);
    const z = -t * t * 0.14 + Math.abs(xn) * 0.03;
    pos.setZ(i, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/* Shared instanced LOD material builder */
function createLODFieldLayer({ count, zMin, zMax, scaleMin, scaleMax, aspectH, texture, alphaTest, windAmp, uTime, getHillHeight, seed }) {
  const rng = mulberry32(seed);
  const geo = new THREE.PlaneGeometry(1, aspectH, 1, 1);
  // Anchor bottom-center of plant card directly on the terrain surface!
  geo.translate(0, aspectH * 0.5, 0);

  const instPhases = new Float32Array(count);
  const instScales = new Float32Array(count);
  const instTints = new Float32Array(count * 3);

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime,
      uMap: { value: texture },
      uFogColor: { value: new THREE.Vector3(0.49, 0.39, 0.33) },
      uSunGlowColor: { value: new THREE.Vector3(0.88, 0.68, 0.44) },
      uWindAmp: { value: windAmp },
      uAlphaTest: { value: alphaTest },
    },
    transparent: true,
    depthWrite: true,
    alphaTest,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      attribute float aPhase;
      attribute float aScale;
      attribute vec3 aTint;

      uniform float uTime;
      uniform float uWindAmp;

      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying vec3 vTint;
      varying float vDist;

      void main() {
        vUv = uv;
        vTint = aTint;

        vec4 worldBase = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);

        // Organic rolling wind wave sweeping across hills (zero sway at root, full sway at bloom!)
        float bend = uv.y * uv.y;
        float wave =
          sin(uTime * 0.92 + worldBase.x * 0.34 + worldBase.z * 0.22 + aPhase) * uWindAmp +
          sin(uTime * 1.65 + worldBase.x * 0.65 - worldBase.z * 0.38) * (uWindAmp * 0.32);

        vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
        vec3 up    = vec3(0.0, 0.96, 0.28);

        vec3 wp = worldBase.xyz + (position.x * right + position.y * up) * aScale + vec3(wave * bend * aScale, 0.0, 0.0);

        vWorldPos = wp;
        vDist = length(wp.xz - vec2(0.0, 7.2));
        gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      uniform sampler2D uMap;
      uniform vec3 uFogColor;
      uniform vec3 uSunGlowColor;
      uniform float uAlphaTest;

      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying vec3 vTint;
      varying float vDist;

      void main() {
        vec4 tex = texture2D(uMap, vUv);
        if (tex.a < uAlphaTest) discard;

        vec3 col = tex.rgb * vTint;

        // Warm backlit amber sunset rim on upper blooms
        float topLight = smoothstep(0.45, 0.95, vUv.y);
        float sx = vWorldPos.x / 18.0;
        float sunAlign = exp(-(sx * sx));
        col += vec3(0.95, 0.72, 0.36) * topLight * (0.08 + 0.14 * sunAlign);

        // Exponential twilight atmospheric fade merging distant hills seamlessly into sunset
        float distT = clamp((vDist - 3.5) / 44.0, 0.0, 1.0);
        float fogArg = max(vDist * 0.025, 0.0);
        float fogFactor = 1.0 - exp(-pow(fogArg, 1.50));
        vec3 fogTarget = mix(uFogColor, uSunGlowColor, sunAlign * 0.52 + 0.16 * smoothstep(0.35, 0.95, distT));
        col = mix(col, fogTarget, clamp(fogFactor * 0.74, 0.0, 0.78));

        // Cozy dusky contrast matching the reference's twilight warmth (never neon-orange!)
        col *= mix(0.78, 0.96, smoothstep(0.08, 0.60, distT));

        gl_FragColor = vec4(col, tex.a);
      }
    `,
  });

  const mesh = new THREE.InstancedMesh(geo, mat, count);
  const dummy = new THREE.Object3D();

  for (let i = 0; i < count; i++) {
    const z = zMin + rng() * (zMax - zMin);
    const maxHalfW = 4.6 + Math.max(0, 1.6 - z) * 0.64;
    const x = (rng() * 2 - 1) * maxHalfW;
    const y = getHillHeight(x, z) - 0.08;

    const sc = scaleMin + rng() * (scaleMax - scaleMin);
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);

    instPhases[i] = rng() * Math.PI * 2;
    instScales[i] = sc;

    const warmth = rng();
    instTints[i * 3 + 0] = 0.85 + warmth * 0.20;
    instTints[i * 3 + 1] = 0.78 + warmth * 0.18;
    instTints[i * 3 + 2] = 0.64 + warmth * 0.14;
  }

  mesh.instanceMatrix.needsUpdate = true;
  geo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(instPhases, 1));
  geo.setAttribute('aScale', new THREE.InstancedBufferAttribute(instScales, 1));
  geo.setAttribute('aTint', new THREE.InstancedBufferAttribute(instTints, 3));

  return mesh;
}

export function createSunflowers(getHillHeight) {
  const group = new THREE.Group();

  const petalTex = createPetalTexture();
  const discTex = createDiscTexture();
  const leafTex = createLeafTexture();
  const lod1Tex = createLOD1PlantTexture();
  const lodBloomTex = createLODBloomTexture();

  const sharedUniforms = {
    uTime: { value: 0 },
  };

  /* ── 3-TIER INSTANCED FIELD LODs (total ~5,750 sunflowers across 3 rolling hills!) ── */
  // LOD 1 (Near-Mid: crisp sunflower + stem + leafy foliage base rooted flush on terrain!)
  const lod1Mesh = createLODFieldLayer({
    count: 1250,
    zMin: 1.5,
    zMax: -11.5,
    scaleMin: 0.46,
    scaleMax: 0.74,
    aspectH: 1.5,
    texture: lod1Tex,
    alphaTest: 0.28,
    windAmp: 0.12,
    uTime: sharedUniforms.uTime,
    getHillHeight,
    seed: 101101,
  });
  group.add(lod1Mesh);

  // LOD 2 (Mid-Far: rich golden cluster cards covering ridge 2)
  const lod2Mesh = createLODFieldLayer({
    count: 1900,
    zMin: -11.0,
    zMax: -26.5,
    scaleMin: 0.40,
    scaleMax: 0.64,
    aspectH: 1.0,
    texture: lodBloomTex,
    alphaTest: 0.24,
    windAmp: 0.08,
    uTime: sharedUniforms.uTime,
    getHillHeight,
    seed: 202202,
  });
  group.add(lod2Mesh);

  // LOD 3 (Far horizon shimmer: dense tiny sunlit amber blooms carpeting ridge 3)
  const lod3Mesh = createLODFieldLayer({
    count: 2600,
    zMin: -25.5,
    zMax: -45.0,
    scaleMin: 0.30,
    scaleMax: 0.50,
    aspectH: 1.0,
    texture: lodBloomTex,
    alphaTest: 0.22,
    windAmp: 0.05,
    uTime: sharedUniforms.uTime,
    getHillHeight,
    seed: 303303,
  });
  group.add(lod3Mesh);

  const totalFieldCount = lod1Mesh.count + lod2Mesh.count + lod3Mesh.count;

  /* ── LOD 0: TEN SCULPTED 3D FOREGROUND HERO SUNFLOWERS (with generous touch hitboxes) ── */
  const heroMeshes = [];
  const heroHitboxes = [];

  const petalGeoOuter = createCurvedPetalGeo(0.50, 0.22, 0.036, 0.08);
  const petalGeoInner = createCurvedPetalGeo(0.44, 0.19, 0.044, 0.035);
  const leafGeo = createCurvedLeafGeo(0.76, 0.46);
  const discGeo = createDomedDiscGeo(0.30, 0.10, 5, 28);

  const petalMatOuter = new THREE.MeshBasicMaterial({
    map: petalTex,
    transparent: true,
    alphaTest: 0.12,
    side: THREE.DoubleSide,
    color: new THREE.Color(0xd09e58),
  });
  const petalMatInner = new THREE.MeshBasicMaterial({
    map: petalTex,
    transparent: true,
    alphaTest: 0.12,
    side: THREE.DoubleSide,
    color: new THREE.Color(0xe2be74),
  });
  const discMat = new THREE.MeshBasicMaterial({
    map: discTex,
    color: new THREE.Color(0xffffff),
  });
  const leafMat = new THREE.MeshBasicMaterial({
    map: leafTex,
    transparent: true,
    alphaTest: 0.18,
    side: THREE.DoubleSide,
    color: new THREE.Color(0xb2be8a),
  });
  const stemMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0x283722) });
  const stemRimMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0x55643a) });

  const glowCanvas = document.createElement('canvas');
  glowCanvas.width = 64;
  glowCanvas.height = 64;
  const gctx = glowCanvas.getContext('2d');
  const gg = gctx.createRadialGradient(32, 32, 6, 32, 32, 32);
  gg.addColorStop(0.0, 'rgba(248, 198, 92, 0.25)');
  gg.addColorStop(0.55, 'rgba(220, 144, 48, 0.09)');
  gg.addColorStop(1.0, 'rgba(220, 144, 48, 0.0)');
  gctx.fillStyle = gg;
  gctx.fillRect(0, 0, 64, 64);
  const glowTex = new THREE.CanvasTexture(glowCanvas);

  const heroConfigs = [
    { x: -1.68, z: 2.35, stemH: 1.56, scale: 0.40, rotY: 0.22, rotX: -0.05, rotZ: 0.08, tilt: 0.06 },
    { x: -1.16, z: 2.65, stemH: 1.72, scale: 0.48, rotY: 0.16, rotX: -0.06, rotZ: 0.05, tilt: 0.04 },
    { x: -0.82, z: 2.98, stemH: 1.24, scale: 0.40, rotY: 0.22, rotX: -0.10, rotZ: 0.12, tilt: 0.08 },
    { x: -0.60, z: 2.38, stemH: 1.74, scale: 0.34, rotY: 0.85, rotX: -0.06, rotZ: 0.16, tilt: 0.14 },
    { x: -0.22, z: 2.75, stemH: 1.66, scale: 0.46, rotY: 0.08, rotX: -0.05, rotZ: -0.02, tilt: -0.03 },
    { x: 0.20, z: 2.96, stemH: 1.32, scale: 0.44, rotY: -0.06, rotX: -0.08, rotZ: -0.05, tilt: -0.04 },
    { x: 0.58, z: 2.68, stemH: 1.50, scale: 0.40, rotY: -0.16, rotX: -0.05, rotZ: -0.06, tilt: -0.06 },
    { x: 1.10, z: 2.62, stemH: 1.56, scale: 0.48, rotY: -0.24, rotX: -0.06, rotZ: -0.06, tilt: -0.05 },
    { x: 0.80, z: 3.08, stemH: 1.08, scale: 0.32, rotY: -0.32, rotX: -0.12, rotZ: -0.16, tilt: -0.12 },
    { x: 1.56, z: 2.25, stemH: 1.44, scale: 0.38, rotY: -0.32, rotX: -0.04, rotZ: -0.10, tilt: -0.08 },
  ];

  const heroRng = mulberry32(884422);

  heroConfigs.forEach((cfg, index) => {
    const baseGroundY = getHillHeight(cfg.x, cfg.z) + 0.50;
    const pivot = new THREE.Group();
    pivot.position.set(cfg.x, baseGroundY, cfg.z);

    const bendX = cfg.tilt * 0.40;
    const stemCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(bendX * 0.35, cfg.stemH * 0.38, 0.03),
      new THREE.Vector3(bendX * 0.85, cfg.stemH * 0.74, 0.015),
      new THREE.Vector3(bendX, cfg.stemH, 0.0),
    ]);
    pivot.add(new THREE.Mesh(new THREE.TubeGeometry(stemCurve, 12, 0.050 * cfg.scale, 8, false), stemMat));

    const rimMesh = new THREE.Mesh(new THREE.TubeGeometry(stemCurve, 10, 0.022 * cfg.scale, 5, false), stemRimMat);
    rimMesh.position.set(0.024 * cfg.scale, 0, 0.032 * cfg.scale);
    pivot.add(rimMesh);

    const leafCount = 3 + (index % 2);
    for (let l = 0; l < leafCount; l++) {
      const frac = 0.28 + l * 0.19 + (heroRng() - 0.5) * 0.05;
      const pt = stemCurve.getPoint(Math.min(frac, 0.84));
      const leafHolder = new THREE.Group();
      leafHolder.position.copy(pt);
      const side = (l % 2 === 0 ? 1 : -1) * (index % 2 === 0 ? 1 : -1);
      leafHolder.rotation.set(
        0.72 + heroRng() * 0.28,
        side * (0.42 + heroRng() * 0.32),
        side * (0.85 + heroRng() * 0.40)
      );
      const ls = cfg.scale * (0.98 + heroRng() * 0.32) * (1.0 - l * 0.10);
      const leafMesh = new THREE.Mesh(leafGeo, leafMat);
      leafMesh.scale.set(ls, ls, ls);
      leafHolder.add(leafMesh);
      pivot.add(leafHolder);
    }

    const head = new THREE.Group();
    head.position.set(bendX, cfg.stemH, 0.04);
    head.rotation.set(cfg.rotX, cfg.rotY, cfg.rotZ);
    head.scale.setScalar(cfg.scale);

    const glowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(1.78, 1.78),
      new THREE.MeshBasicMaterial({
        map: glowTex,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    glowPlane.position.z = -0.06;
    head.add(glowPlane);

    for (let i = 0; i < 18; i++) {
      const pWrap = new THREE.Group();
      pWrap.rotation.z = (i / 18) * Math.PI * 2 + (heroRng() - 0.5) * 0.05;
      const pMesh = new THREE.Mesh(petalGeoOuter, petalMatOuter);
      pMesh.position.set(0, 0.22, -0.025);
      pMesh.rotation.x = -0.16 + (heroRng() - 0.5) * 0.10;
      pMesh.rotation.y = (heroRng() - 0.5) * 0.10;
      const sc = 0.92 + heroRng() * 0.16;
      pMesh.scale.set(sc, sc * (0.94 + heroRng() * 0.14), 1);
      pWrap.add(pMesh);
      head.add(pWrap);
    }

    for (let i = 0; i < 17; i++) {
      const pWrap = new THREE.Group();
      pWrap.rotation.z = ((i + 0.5) / 17) * Math.PI * 2 + (heroRng() - 0.5) * 0.05;
      const pMesh = new THREE.Mesh(petalGeoInner, petalMatInner);
      pMesh.position.set(0, 0.21, 0.008);
      pMesh.rotation.x = -0.08 + (heroRng() - 0.5) * 0.08;
      const sc = 0.90 + heroRng() * 0.14;
      pMesh.scale.set(sc, sc, 1);
      pWrap.add(pMesh);
      head.add(pWrap);
    }

    const discMesh = new THREE.Mesh(discGeo, discMat);
    discMesh.position.z = 0.015;
    head.add(discMesh);
    pivot.add(head);

    const hitbox = new THREE.Mesh(
      new THREE.SphereGeometry(0.95 * cfg.scale, 10, 10),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitbox.position.set(bendX, cfg.stemH, 0.10);
    hitbox.userData.heroIndex = index;
    pivot.add(hitbox);
    heroHitboxes.push(hitbox);

    group.add(pivot);

    heroMeshes.push({
      index,
      pivot,
      head,
      hitbox,
      basePos: new THREE.Vector3(cfg.x, baseGroundY, cfg.z),
      headBasePos: new THREE.Vector3(bendX, cfg.stemH, 0.04),
      headBaseRot: new THREE.Euler(cfg.rotX, cfg.rotY, cfg.rotZ),
      headBaseScale: cfg.scale,
      phase: heroRng() * Math.PI * 2,
      pick: 0,
      pickVel: 0,
      targetPick: 0,
    });
  });

  /* ── Foreground lush grass & deep shadow bed ── */
  const skirtGeo = new THREE.PlaneGeometry(14, 3.8);
  const skirtMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      varying vec2 vUv;
      void main() {
        float a = smoothstep(0.95, 0.42, vUv.y);
        vec3 col = mix(vec3(0.046, 0.080, 0.070), vec3(0.088, 0.120, 0.088), vUv.y);
        gl_FragColor = vec4(col, a * 0.99);
      }
    `,
  });
  const skirtMesh = new THREE.Mesh(skirtGeo, skirtMat);
  skirtMesh.position.set(0, 0.72, 2.52);
  skirtMesh.renderOrder = 1;
  group.add(skirtMesh);

  const bladeCount = 460;
  const bladeGeo = new THREE.PlaneGeometry(0.082, 1.0, 1, 6);
  bladeGeo.translate(0, 0.5, 0);
  const bPos = bladeGeo.attributes.position;
  for (let i = 0; i < bPos.count; i++) {
    const y = bPos.getY(i);
    bPos.setX(i, bPos.getX(i) * (1.0 - Math.pow(y, 1.38)));
    bPos.setZ(i, y * y * 0.24);
  }
  bladeGeo.computeVertexNormals();

  const bladeMat = new THREE.ShaderMaterial({
    uniforms: { uTime: sharedUniforms.uTime },
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      attribute float aPhase;
      attribute vec3 aColor;
      uniform float uTime;
      varying vec3 vColor;
      varying float vH;
      void main() {
        vColor = aColor;
        vH = position.y;
        vec3 p = position;
        p.x += sin(uTime * 1.15 + aPhase) * 0.11 * p.y * p.y;
        gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      varying vec3 vColor;
      varying float vH;
      void main() {
        vec3 col = mix(vColor * 0.45, vColor * 1.42, smoothstep(0.18, 0.98, vH));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const grassMesh = new THREE.InstancedMesh(bladeGeo, bladeMat, bladeCount);
  const bladePhases = new Float32Array(bladeCount);
  const bladeColors = new Float32Array(bladeCount * 3);
  const grng = mulberry32(55123);
  const dummy = new THREE.Object3D();

  for (let i = 0; i < bladeCount; i++) {
    const x = (grng() * 2 - 1) * 2.55;
    const z = 3.15 + grng() * 2.0;
    const y = -0.35 + (grng() - 0.5) * 0.18;
    const h = 0.74 + grng() * 1.32;
    const w = 0.52 + grng() * 0.78;
    dummy.position.set(x, y, z);
    dummy.rotation.set((grng() - 0.5) * 0.22, (grng() - 0.5) * 0.90, (grng() - 0.5) * 0.62);
    dummy.scale.set(w, h, 1);
    dummy.updateMatrix();
    grassMesh.setMatrixAt(i, dummy.matrix);

    bladePhases[i] = grng() * Math.PI * 2;
    const tint = grng();
    bladeColors[i * 3 + 0] = 0.08 + tint * 0.07;
    bladeColors[i * 3 + 1] = 0.13 + tint * 0.10;
    bladeColors[i * 3 + 2] = 0.095 + tint * 0.05;
  }
  grassMesh.instanceMatrix.needsUpdate = true;
  bladeGeo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(bladePhases, 1));
  bladeGeo.setAttribute('aColor', new THREE.InstancedBufferAttribute(bladeColors, 3));
  grassMesh.renderOrder = 2;
  group.add(grassMesh);

  /* ── Spring-damper pick physics API ── */
  const pickTargetWorld = new THREE.Vector3();

  function setPickedIndex(idx) {
    heroMeshes.forEach((h) => {
      h.targetPick = h.index === idx ? 1 : 0;
    });
  }

  function snapPickState(idx) {
    heroMeshes.forEach((h) => {
      h.targetPick = h.index === idx ? 1 : 0;
      h.pick = h.targetPick;
      h.pickVel = 0;
    });
  }

  function getHeroWorldHeadPos(idx, out = new THREE.Vector3()) {
    const h = heroMeshes[idx];
    if (!h) return out.set(0, 2, 3);
    h.head.getWorldPosition(out);
    return out;
  }

  function update(time, dt, camera) {
    sharedUniforms.uTime.value = time;

    const stiffness = 62;
    const damping = 11.5;

    for (let i = 0; i < heroMeshes.length; i++) {
      const h = heroMeshes[i];
      const force = (h.targetPick - h.pick) * stiffness - h.pickVel * damping;
      h.pickVel += force * dt;
      h.pick += h.pickVel * dt;
      const p = Math.max(0, Math.min(1.18, h.pick));

      const swayWeight = Math.max(0, 1 - p * 0.9);
      h.pivot.rotation.set(
        Math.cos(time * 0.72 + h.phase * 1.3) * 0.018 * swayWeight,
        0,
        Math.sin(time * 0.95 + h.phase) * 0.032 * swayWeight
      );

      if (p > 0.001) {
        const worldPos = h.basePos.clone().add(h.headBasePos);
        pickTargetWorld.set(
          THREE.MathUtils.lerp(worldPos.x, 0.0, 0.55),
          THREE.MathUtils.lerp(worldPos.y, 1.98, 0.85),
          THREE.MathUtils.lerp(worldPos.z, 4.75, 0.85)
        );
        const localTarget = h.pivot.worldToLocal(pickTargetWorld.clone());
        h.head.position.lerpVectors(h.headBasePos, localTarget, p);
        h.head.rotation.set(
          THREE.MathUtils.lerp(h.headBaseRot.x, -0.04, p),
          THREE.MathUtils.lerp(h.headBaseRot.y, 0.0, p),
          THREE.MathUtils.lerp(h.headBaseRot.z, 0.0, p)
        );
        h.head.scale.setScalar(h.headBaseScale * (1.0 + p * 0.35));
      } else {
        h.head.position.copy(h.headBasePos);
        h.head.rotation.copy(h.headBaseRot);
        h.head.scale.setScalar(h.headBaseScale);
      }
    }

    if (camera) camera.updateMatrixWorld();
  }

  return {
    group,
    heroHitboxes,
    heroMeshes,
    totalFieldCount,
    setPickedIndex,
    snapPickState,
    getHeroWorldHeadPos,
    update,
  };
}
