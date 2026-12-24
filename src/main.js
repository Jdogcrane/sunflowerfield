import { CONFIG } from './config.js';
import { maybeMountDebugPanel } from './debugPanel.js';

const canvas = document.getElementById('scene');
const ctx = canvas.getContext('2d', { alpha: false });

let width = 0; // CSS pixels
let height = 0;

function resize() {
  width = window.innerWidth;
  height = window.innerHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

window.addEventListener('resize', resize);
window.addEventListener('orientationchange', resize);
resize();

// State machine: idle | picking | reading
let state = 'idle';

// Pointer events give CSS-pixel coordinates via clientX/clientY,
// matching our unscaled drawing transform.
canvas.addEventListener('pointerdown', (e) => {
  const x = e.clientX;
  const y = e.clientY;
  console.log(`tap at (${x}, ${y}) css px`);
  if (state === 'idle') {
    // Placeholder: no hero flowers yet (Slice 2+).
  }
});

// Placeholder render: dark purple gradient to verify loop + debug panel.
function drawPlaceholder() {
  const g = ctx.createLinearGradient(0, 0, 0, height);
  g.addColorStop(0, CONFIG.palette.skyZenith);
  g.addColorStop(0.5, CONFIG.palette.skyUpperMid);
  g.addColorStop(1, CONFIG.palette.skyLowerMid);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, width, height);
}

const MAX_DT = 0.05; // clamp to avoid huge jumps after tab switches
let lastTime = 0;

function frame(time) {
  const dt = lastTime === 0 ? 0 : Math.min((time - lastTime) / 1000, MAX_DT);
  lastTime = time;
  drawPlaceholder();
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);

maybeMountDebugPanel();