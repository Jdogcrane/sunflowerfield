import * as THREE from 'three';
import { createSky } from './sky.js';
import { createClouds } from './clouds.js';
import { createTerrain } from './terrain.js';
import { createSunflowers } from './sunflowers.js';
import { createParticles } from './particles.js';
import { createUI } from './ui.js';

const DEFAULT_COMPLIMENTS = [
  'Your warmth makes quiet moments feel like the best part of the day.',
  'You carry a gentle kind of light that puts everyone around you at ease.',
  'The care you give to small details turns ordinary days into keepsakes.',
  'Being near you feels like catching the last golden hour of a long summer.',
  'Your laughter has a way of softening even the heaviest evenings.',
  'You notice the beauty other people rush right past.',
  'There is a steady, comforting grace in the way you show up for people.',
  'You make people feel genuinely heard without ever forcing a word.',
  "Your kindness leaves little trails of warmth long after you've left the room.",
  'Even on cloudy days, you have a quiet talent for finding the horizon.',
];

async function loadCompliments() {
  try {
    const res = await fetch('./data/compliments.json');
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    if (Array.isArray(data) && data.length > 0) return data;
  } catch (err) {
    console.warn('Using bundled compliments fallback:', err);
  }
  return DEFAULT_COMPLIMENTS;
}

async function init() {
  const compliments = await loadCompliments();

  const canvas = document.getElementById('scene');
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: true,
  });

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(dpr);
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping; // Hand-crafted painterly shader colors

  const scene = new THREE.Scene();

  // Subtle exponential fog complementing our custom terrain & field shaders
  scene.fog = new THREE.FogExp2(0x5d394c, 0.018);

  // Portrait-tuned camera matching reference horizon at ~40.2% from top
  const camera = new THREE.PerspectiveCamera(
    45,
    window.innerWidth / window.innerHeight,
    0.1,
    120
  );
  const baseCamPos = new THREE.Vector3(0, 2.55, 7.2);
  const baseLookAt = new THREE.Vector3(0, 2.15, -18);
  camera.position.copy(baseCamPos);
  camera.lookAt(baseLookAt);

  // Build layered twilight sunflower scene
  const sky = createSky();
  scene.add(sky.mesh);

  const clouds = createClouds();
  scene.add(clouds.mesh);

  const terrain = createTerrain();
  scene.add(terrain.group);

  const sunflowers = createSunflowers(terrain.getHillHeight);
  scene.add(sunflowers.group);

  const particles = createParticles();
  scene.add(particles.group);

  // Interaction & UI state
  let activeFlowerIdx = -1;
  let noteRevealTimer = null;
  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();
  const parallaxTarget = new THREE.Vector2(0, 0);
  const parallaxCurrent = new THREE.Vector2(0, 0);
  const tmpOrigin = new THREE.Vector3();

  const ui = createUI({
    compliments,
    onDismiss: () => {
      if (noteRevealTimer) {
        clearTimeout(noteRevealTimer);
        noteRevealTimer = null;
      }
      activeFlowerIdx = -1;
      sunflowers.setPickedIndex(-1);
    },
  });

  function pickFlower(heroIdx, { instant = false } = {}) {
    if (heroIdx < 0 || heroIdx >= sunflowers.heroMeshes.length) return;
    if (noteRevealTimer) {
      clearTimeout(noteRevealTimer);
      noteRevealTimer = null;
    }

    activeFlowerIdx = heroIdx;
    sunflowers.setPickedIndex(heroIdx);

    // Emit gentle golden pollen burst from the picked bloom
    sunflowers.getHeroWorldHeadPos(heroIdx, tmpOrigin);
    particles.emitPollenBurst(tmpOrigin);

    if (instant) {
      sunflowers.snapPickState(heroIdx);
      ui.showNote(heroIdx, { instant: true });
      renderFrame();
    } else {
      // Let the bloom begin lifting smoothly before the vellum note softly settles in
      noteRevealTimer = setTimeout(() => {
        if (activeFlowerIdx === heroIdx) {
          ui.showNote(heroIdx);
        }
      }, 240);
    }
  }

  // Responsive resizing (keeps mobile 100dvh crisp & capped at DPR 2)
  function handleResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(nextDpr);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Slight FOV widening on ultra-narrow or wide screens keeps foreground hero flowers framed
    const aspect = w / h;
    if (aspect < 0.52) {
      camera.fov = 50;
    } else if (aspect > 0.72) {
      camera.fov = 40;
    } else {
      camera.fov = 45;
    }
    camera.updateProjectionMatrix();
    sky.uniforms.uResolution.value.set(w * nextDpr, h * nextDpr);
    particles.setPixelRatio(nextDpr);
  }
  window.addEventListener('resize', handleResize);
  handleResize();

  // Pointer & touch raycasting for picking hero sunflowers
  canvas.addEventListener('pointerdown', (e) => {
    if (ui.isOpen) return;

    const rect = canvas.getBoundingClientRect();
    pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    raycaster.setFromCamera(pointerNdc, camera);
    const hits = raycaster.intersectObjects(sunflowers.heroHitboxes, false);
    if (hits.length > 0) {
      const idx = hits[0].object.userData.heroIndex;
      if (typeof idx === 'number') {
        pickFlower(idx);
      }
    }
  });

  // Gentle parallax drift on pointer move (desktop + touch drag)
  window.addEventListener(
    'pointermove',
    (e) => {
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = (e.clientY / window.innerHeight) * 2 - 1;
      parallaxTarget.set(nx * 0.14, -ny * 0.08);
    },
    { passive: true }
  );

  // Subtle hover cursor feedback when hovering hero hitboxes on desktop
  window.addEventListener(
    'pointermove',
    (e) => {
      if (ui.isOpen || e.pointerType === 'touch') return;
      const rect = canvas.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(sunflowers.heroHitboxes, false);
      canvas.style.cursor = hits.length > 0 ? 'pointer' : 'default';
    },
    { passive: true }
  );

  // Main animation loop
  let clockStart = performance.now();
  let lastTime = clockStart;
  let simTime = 0;
  let frozen = false;

  function renderFrame() {
    renderer.render(scene, camera);
  }

  function animate(now) {
    requestAnimationFrame(animate);
    if (frozen) return;

    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    simTime += dt;

    // Gentle camera parallax
    parallaxCurrent.lerp(parallaxTarget, 1 - Math.exp(-dt * 3.5));
    camera.position.set(
      baseCamPos.x + parallaxCurrent.x,
      baseCamPos.y + parallaxCurrent.y,
      baseCamPos.z
    );
    camera.lookAt(baseLookAt.x + parallaxCurrent.x * 0.25, baseLookAt.y, baseLookAt.z);

    sky.update(simTime);
    clouds.update(simTime);
    sunflowers.update(simTime, dt, camera);
    particles.update(simTime, dt);

    renderFrame();
  }
  requestAnimationFrame(animate);

  // Expose clean debug hooks for automated visual comparison & testing
  window.__SUNFLOWER_DEBUG__ = {
    scene,
    camera,
    sunflowers,
    ui,
    sky,
    clouds,
    terrain,
    particles,
    freezeAt(t = 0) {
      frozen = true;
      simTime = t;
      parallaxCurrent.set(0, 0);
      camera.position.copy(baseCamPos);
      camera.lookAt(baseLookAt);
      sky.update(simTime);
      clouds.update(simTime);
      sunflowers.update(simTime, 0.016, camera);
      particles.update(simTime, 0.016);
      renderFrame();
    },
    showReferenceNoteState() {
      this.freezeAt(0);
      // Display the note card without lifting a flower right over the hero cluster
      // (so we can verify 1:1 visual alignment with the reference image)
      ui.showNote(0, { instant: true });
      renderFrame();
    },
    pickHeroInstant(idx = 3) {
      pickFlower(idx, { instant: true });
    },
    dismiss() {
      ui.hideNote();
    },
    getReadyState() {
      return {
        fieldCount: sunflowers.totalFieldCount,
        heroCount: sunflowers.heroMeshes.length,
        isOpen: ui.isOpen,
        pickedCount: ui.pickedCount,
      };
    },
  };
}

init();
