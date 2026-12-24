import { CONFIG } from './config.js';

const PARAMS = [
  { path: 'palette.skyZenith', label: 'Sky Zenith', type: 'color' },
  { path: 'palette.skyUpperMid', label: 'Sky Upper-Mid', type: 'color' },
  { path: 'palette.skyLowerMid', label: 'Sky Lower-Mid', type: 'color' },
  { path: 'palette.horizonGlowInner', label: 'Horizon Glow (inner)', type: 'color' },
  { path: 'palette.horizonGlowOuter', label: 'Horizon Glow (outer)', type: 'color' },
  { path: 'palette.cloudSilverLining', label: 'Cloud Lining', type: 'color' },
  { path: 'palette.petalBase', label: 'Petal Base', type: 'color' },
  { path: 'palette.petalTip', label: 'Petal Tip', type: 'color' },
  { path: 'palette.seedDisc', label: 'Seed Disc', type: 'color' },
  { path: 'layout.horizonRatio', label: 'Horizon Ratio', type: 'range', min: 0.2, max: 0.7, step: 0.01 },
  { path: 'clouds.count', label: 'Cloud Count', type: 'range', min: 0, max: 12, step: 1 },
  { path: 'clouds.speed', label: 'Cloud Speed', type: 'range', min: 0, max: 40, step: 1 },
  { path: 'clouds.amplitude', label: 'Cloud Amplitude', type: 'range', min: 0, max: 20, step: 1 },
  { path: 'wind.speed', label: 'Wind Speed', type: 'range', min: 0, max: 3, step: 0.1 },
  { path: 'wind.amplitude', label: 'Wind Amplitude', type: 'range', min: 0, max: 40, step: 1 },
  { path: 'flowers.heroCount', label: 'Hero Flowers', type: 'range', min: 3, max: 15, step: 1 },
];

function getPath(obj, path) {
  return path.split('.').reduce((o, k) => o[k], obj);
}

function setPath(obj, path, value) {
  const keys = path.split('.');
  const last = keys.pop();
  keys.reduce((o, k) => o[k], obj)[last] = value;
}

export function maybeMountDebugPanel() {
  if (new URLSearchParams(location.search).get('debug') !== '1') return;

  const drawer = document.createElement('div');
  drawer.style.cssText =
    'position:fixed;bottom:0;right:0;z-index:10;max-height:60dvh;overflow-y:auto;' +
    'background:rgba(13,7,28,0.92);color:#eef4ff;font:12px monospace;padding:8px;' +
    'border-top-left-radius:8px;touch-action:auto;';

  const toggle = document.createElement('button');
  toggle.textContent = 'Debug';
  toggle.style.cssText = 'display:block;margin-bottom:6px;background:#24103d;color:#eef4ff;border:1px solid #4e1f59;border-radius:4px;padding:4px 10px;';
  const body = document.createElement('div');
  body.style.display = 'none';
  let open = false;
  toggle.addEventListener('click', () => {
    open = !open;
    body.style.display = open ? 'block' : 'none';
  });
  drawer.appendChild(toggle);

  for (const p of PARAMS) {
    const row = document.createElement('label');
    row.style.cssText = 'display:flex;align-items:center;gap:6px;margin:4px 0;';
    const span = document.createElement('span');
    span.style.cssText = 'width:130px;';
    span.textContent = p.label;
    row.appendChild(span);
    if (p.type === 'color') {
      const input = document.createElement('input');
      input.type = 'color';
      input.value = getPath(CONFIG, p.path);
      input.addEventListener('input', () => setPath(CONFIG, p.path, input.value));
      row.appendChild(input);
    } else {
      const input = document.createElement('input');
      input.type = 'range';
      input.min = p.min;
      input.max = p.max;
      input.step = p.step;
      input.value = getPath(CONFIG, p.path);
      const val = document.createElement('span');
      val.textContent = input.value;
      input.addEventListener('input', () => {
        setPath(CONFIG, p.path, Number(input.value));
        val.textContent = input.value;
      });
      row.appendChild(input);
      row.appendChild(val);
    }
    body.appendChild(row);
  }

  const copy = document.createElement('button');
  copy.textContent = 'Copy Config JSON';
  copy.style.cssText = 'margin-top:6px;background:#4e1f59;color:#eef4ff;border:none;border-radius:4px;padding:4px 10px;';
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(CONFIG, null, 2));
      copy.textContent = 'Copied!';
    } catch {
      copy.textContent = JSON.stringify(CONFIG);
    }
    setTimeout(() => { copy.textContent = 'Copy Config JSON'; }, 1200);
  });
  body.appendChild(copy);

  drawer.appendChild(body);
  document.body.appendChild(drawer);
}