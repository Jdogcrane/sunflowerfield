import * as THREE from 'three';

/**
 * Shared rolling hill elevation function (world units).
 * Sculpted to match the reference's 3 unmistakable sweeping ridges:
 * - Ridge 1 (near-mid, z≈-7.5): sweeps HIGH on the right (y≈57%), dips down left-center
 * - Ridge 2 (mid-far, z≈-19.5): sweeps HIGH on the left (y≈48%), slopes gracefully into center valley
 * - Ridge 3 (far, z≈-34): luminous amber-gold slope rising on the right toward the sunset glow
 */
export function getHillHeight(x, z) {
  const d = Math.max(0, 6.5 - z);

  // Foreground gentle dip right under camera so stems & grass sit cleanly
  const fgDip = -0.32 * Math.exp(-Math.pow((z - 3.4) / 3.2, 2));

  // Ridge 1 — sweeping right-side dominant foreground crest
  const r1 =
    (Math.sin(x * 0.21 - 0.72) * 1.15 + Math.cos(x * 0.10 + 0.6) * 0.35 + 0.32) *
    Math.exp(-Math.pow((z + 7.5) / 5.8, 2));

  // Ridge 2 — mid-left sweeping golden hill sloping down into center valley
  const r2 =
    (Math.sin(-x * 0.145 + 0.55) * 1.38 + Math.cos(x * 0.08 - 0.25) * 0.42 + 0.72) *
    Math.exp(-Math.pow((z + 19.5) / 8.0, 2));

  // Ridge 3 — distant right golden backlit hill sloping toward center sunset gap
  const r3 =
    (Math.sin(x * 0.105 - 0.85) * 1.88 + 0.82) *
    Math.exp(-Math.pow((z + 34.0) / 10.5, 2));

  const micro =
    Math.sin(x * 0.58 + z * 0.34) * 0.08 +
    Math.cos(x * 0.28 - z * 0.46) * 0.10;

  const rise = d * 0.072;

  return -0.24 + rise + fgDip + r1 + r2 + r3 + micro;
}

/**
 * Creates:
 * 1) Displaced 3-ridge rolling meadow with painterly grass-grain & golden sunlit crests
 * 2) Distant layered purple mountains + stylized rounded billowing bush/tree canopies
 *    with warm sunset rim lighting along their ridges (matching the reference!)
 */
export function createTerrain() {
  const group = new THREE.Group();

  const width = 68;
  const depth = 56;
  const geo = new THREE.PlaneGeometry(width, depth, 128, 108);
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, 0, -20);

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    pos.setY(i, getHillHeight(x, z));
  }
  geo.computeVertexNormals();

  const terrainUniforms = {
    uFogColor: { value: new THREE.Vector3(0.45, 0.34, 0.37) },
    uSunGlowColor: { value: new THREE.Vector3(0.92, 0.70, 0.44) },
  };

  const terrainMat = new THREE.ShaderMaterial({
    uniforms: terrainUniforms,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      varying vec3 vNormalW;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vNormalW = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      varying vec3 vWorldPos;
      varying vec3 vNormalW;
      uniform vec3 uFogColor;
      uniform vec3 uSunGlowColor;

      float hash21(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 41.3);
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
        mat2 m = mat2(0.8, 0.6, -0.6, 0.8);
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p = m * p * 2.1 + vec2(1.3, 4.7);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        float dist = length(vWorldPos.xz - vec2(0.0, 7.2));
        float distT = clamp((dist - 3.5) / 44.0, 0.0, 1.0);

        // Rich multi-scale painterly meadow texture (eliminates smooth plastic shading!)
        float nBroad = fbm(vWorldPos.xz * 0.42);
        float nTuft  = fbm(vWorldPos.xz * 2.4);
        float nFine  = noise(vWorldPos.xz * 7.5);
        float painterTex = nBroad * 0.45 + nTuft * 0.35 + nFine * 0.20;

        // Distinct dark mossy valleys vs luminous golden-olive backlit crests
        vec3 colDeepShadow  = vec3(0.075, 0.11, 0.082);
        vec3 colValleyOlive = vec3(0.20, 0.225, 0.155);
        vec3 colSunlitGold  = vec3(0.62, 0.47, 0.24);
        vec3 colCrestAmber  = vec3(0.82, 0.62, 0.34);

        // Strong directional sunset lighting sculpting the 3 rolling hill waves
        vec3 sunDir = normalize(vec3(0.16, 0.36, -0.92));
        float ndl = clamp(dot(vNormalW, sunDir) * 0.5 + 0.5, 0.0, 1.0);
        // Upward-facing crest rims catch golden sky light
        float slopeCatch = smoothstep(0.22, 0.80, ndl) * smoothstep(0.08, 0.52, distT);
        // Valley shadow hollows dip toward dusky cool olive-plum
        float valleyShade = smoothstep(0.55, 0.12, vNormalW.y - 0.18 + (vWorldPos.z + 18.0) * 0.008);

        vec3 baseCol = mix(colDeepShadow, colValleyOlive, smoothstep(0.04, 0.38, distT + (painterTex - 0.5) * 0.24));
        baseCol = mix(baseCol, colSunlitGold, slopeCatch * (0.58 + 0.42 * nTuft));
        baseCol = mix(baseCol, vec3(0.22, 0.19, 0.24), valleyShade * 0.32 * smoothstep(0.18, 0.72, distT));

        // Dappled golden sunflower carpet shimmer across the sunlit distant ridges
        float goldenCarpet = smoothstep(0.22, 0.70, distT) * smoothstep(0.32, 0.84, painterTex) * smoothstep(0.28, 0.78, ndl);
        baseCol = mix(baseCol, colCrestAmber, goldenCarpet * 0.68);

        // Painterly micro-grain strokes across soil/foliage
        baseCol += (nFine - 0.5) * 0.06;

        // Warm amber-rose atmospheric haze melting furthest hills into the sunset
        float cx = vWorldPos.x / 15.0;
        float centerSun = exp(-(cx * cx));
        vec3 fogCol = mix(uFogColor, vec3(0.84, 0.56, 0.41), centerSun * 0.68);
        float farg = max(dist * 0.022, 0.0);
        float fogFactor = 1.0 - exp(-pow(farg, 1.50));
        vec3 col = mix(baseCol, fogCol, clamp(fogFactor * 0.70, 0.0, 0.76));

        // Glowing sunlit ribbon along far right-center ridge crest
        float rightRidge = smoothstep(-4.0, 12.0, vWorldPos.x) * smoothstep(0.45, 0.92, distT) * smoothstep(0.40, 0.85, ndl);
        col += uSunGlowColor * rightRidge * 0.22;
        col += uSunGlowColor * smoothstep(0.55, 0.96, distT) * centerSun * 0.20;

        // Dark mossy grounding right under bottom foreground grass
        float fgDark = 1.0 - smoothstep(1.2, 5.0, dist);
        col = mix(col, vec3(0.065, 0.095, 0.075), fgDark * 0.88);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const terrainMesh = new THREE.Mesh(geo, terrainMat);
  group.add(terrainMesh);

  // ── Stylized Layered Purple Mountains & Rounded Billowing Tree Canopies ──
  // Carefully matches the reference's soft romantic hills and rounded plum bush/tree silhouettes!
  const ridgeGeo = new THREE.PlaneGeometry(2, 2);
  const ridgeMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: false,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.998, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      varying vec2 vUv;

      float hash(float x) {
        return fract(sin(x * 127.1) * 43758.5453);
      }
      float hash21(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 34.5);
        return fract(p.x * p.y);
      }
      float noise1(float x) {
        float i = floor(x);
        float f = fract(x);
        float u = f * f * (3.0 - 2.0 * f);
        return mix(hash(i), hash(i + 1.0), u);
      }
      float fbm1(float x) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise1(x);
          x = x * 2.13 + 3.7;
          a *= 0.5;
        }
        return v;
      }

      // Soft rounded tree/bush canopy dome silhouette
      float treeCluster(vec2 uv, float cx, float baseH, float rx, float ry) {
        float dx = (uv.x - cx) / rx;
        if (abs(dx) > 1.0) return -1.0;
        float dome = sqrt(max(0.0, 1.0 - dx * dx)) * ry;
        return baseH + dome;
      }

      void main() {
        float x = vUv.x;
        float y = vUv.y;

        // Layer 1 (furthest): soft mauve-rose mountain dipping gracefully to sunset center (x=0.50)
        float hFar = 0.576
          + 0.026 * pow(abs(x - 0.50) * 2.0, 1.25)
          + 0.011 * fbm1(x * 7.5 + 1.2);

        // Layer 2 (mid-far): bruised-violet gentle rolling hill ridge
        float hMid = 0.560
          + 0.028 * pow(abs(x - 0.48) * 2.0, 1.32)
          + 0.013 * fbm1(x * 10.5 + 4.4);

        // Stylized overlapping rounded tree/bush canopies on both left & right flanks (matching reference!)
        float hTrees = hMid;
        // Left hedgerow cluster
        hTrees = max(hTrees, treeCluster(vUv, 0.02, 0.568, 0.068, 0.036));
        hTrees = max(hTrees, treeCluster(vUv, 0.09, 0.570, 0.056, 0.030));
        hTrees = max(hTrees, treeCluster(vUv, 0.14, 0.568, 0.048, 0.026));
        hTrees = max(hTrees, treeCluster(vUv, 0.19, 0.566, 0.040, 0.022));
        hTrees = max(hTrees, treeCluster(vUv, 0.24, 0.565, 0.032, 0.015));
        // Subtle mid-left lone bush
        hTrees = max(hTrees, treeCluster(vUv, 0.30, 0.562, 0.024, 0.012));
        // Right iconic rounded tree cluster hugging the golden sunset slope
        hTrees = max(hTrees, treeCluster(vUv, 0.72, 0.564, 0.036, 0.020));
        hTrees = max(hTrees, treeCluster(vUv, 0.77, 0.566, 0.048, 0.026));
        hTrees = max(hTrees, treeCluster(vUv, 0.83, 0.570, 0.062, 0.034));
        hTrees = max(hTrees, treeCluster(vUv, 0.91, 0.574, 0.078, 0.042));
        hTrees = max(hTrees, treeCluster(vUv, 0.98, 0.576, 0.065, 0.036));

        // Organic leafy edge scallop so canopies feel illustrated, never geometric circles
        float leafEdge = (fbm1(x * 78.0 + 2.1) - 0.5) * 0.0055 * smoothstep(0.002, 0.015, hTrees - hMid);
        hTrees += leafEdge;

        vec3 col = vec3(0.0);
        float a = 0.0;

        if (y < hFar) {
          float sdx = (x - 0.50) * 3.0;
          float sunProx = exp(-(sdx * sdx));
          col = mix(vec3(0.32, 0.20, 0.31), vec3(0.68, 0.39, 0.38), sunProx * 0.72);
          float rim = smoothstep(0.014, 0.0, hFar - y);
          col += vec3(0.95, 0.58, 0.40) * rim * sunProx * 0.52;
          a = 1.0;
        }
        if (y < hTrees) {
          float sdx = (x - 0.50) * 2.5;
          float sunProx = exp(-(sdx * sdx));
          float depthShade = smoothstep(hTrees, hTrees - 0.042, y);
          vec3 crownLit = mix(vec3(0.24, 0.165, 0.255), vec3(0.46, 0.27, 0.31), sunProx * 0.65);
          vec3 deepShade = vec3(0.145, 0.115, 0.185);
          col = mix(crownLit, deepShade, depthShade * 0.78);
          // Soft warm amber-peach rim kissing the rounded tops of every bush/tree!
          float rim = smoothstep(0.007, 0.0, hTrees - y);
          col += vec3(0.84, 0.50, 0.38) * rim * (0.42 + 0.58 * sunProx);
          // Subtle painterly grain inside treeline
          col += (hash21(gl_FragCoord.xy) - 0.5) * 0.022;
          a = 1.0;
        }

        if (a < 0.01) discard;
        // Extend cleanly behind 3D hills so zero horizon gap ever appears
        a *= smoothstep(0.46, 0.52, y);
        gl_FragColor = vec4(col, a);
      }
    `,
  });
  const ridgeMesh = new THREE.Mesh(ridgeGeo, ridgeMat);
  ridgeMesh.frustumCulled = false;
  ridgeMesh.renderOrder = -80;
  group.add(ridgeMesh);

  return {
    group,
    getHillHeight,
    uniforms: terrainUniforms,
  };
}
