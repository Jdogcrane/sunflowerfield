# Project: Twilight Sunflower Field (Mobile-First Interactive Canvas)

## Goal
A single-screen, phone-focused (9:16 portrait) interactive experience: a swaying sunflower field under a dark purple sunset with fluffy, silver-lined clouds. Tapping foreground hero sunflowers smoothly picks them and reveals a warm paper note with a unique compliment.

## Architecture & Constraints
- **Zero dependencies**: Pure HTML5, CSS3, and native ES Modules (`<script type="module" src="./src/main.js"></script>`).
- **Small isolated modules** (keep each file under ~200 lines):
  - `index.html`, `style.css`
  - `data/compliments.json`
  - `src/config.js` — Single source of truth for all colors, sizes, wind, and layout parameters.
  - `src/sky.js` — Sunset gradient, horizon glow, subtle zenith stars, cached grain overlay.
  - `src/clouds.js` — Offscreen-baked fluffy silver-lined cumulus clouds with slow drift.
  - `src/sunflower.js` — Procedural sunflower renderer (stem, leaves, 2 staggered petal rings, phyllotaxis seed disc, rim highlight).
  - `src/field.js` — 3 depth layers (far silhouette, mid-field, 9–11 interactive hero sunflowers), rolling wind waves, tap hit-testing.
  - `src/particles.js` — Ambient twilight fireflies + golden pollen burst on flower pick.
  - `src/noteCard.js` — DOM overlay for the compliment note card (cream vellum paper, serif/handwritten feel, tap anywhere to dismiss).
  - `src/debugPanel.js` — Collapsible live-tuning drawer ONLY mounted when `?debug=1` is in the URL, with a "Copy Config JSON" button.
  - `src/main.js` — Canvas setup, DPR scaling, `requestAnimationFrame` loop, pointer events, state machine (`idle` | `picking` | `reading`).

## Mobile & Performance Rules
- Viewport: `100dvh` x `100vw`, `overflow: hidden`, `touch-action: none`, `user-select: none`, dark background `#0d071c` on `html, body` to prevent white flashes.
- Canvas context: `canvas.getContext('2d', { alpha: false })`. Cap DPR at `Math.min(window.devicePixelRatio || 1, 2)`.
- **No `shadowBlur` inside the `requestAnimationFrame` loop.** Pre-render clouds, glows, and grain texture to offscreen `<canvas>` elements once on init/resize, then composite with `drawImage`.
- Use Pointer Events (`pointerdown`) so touch and mouse work identically without 300ms delay.
- Touch hitboxes on hero sunflowers must be generous: minimum `48px` CSS pixel radius centered on the bloom.

## Exact Art Direction & Rendering Recipes
- **Color Palette (defaults in `src/config.js`)**:
  - Sky zenith: `#0d071c`
  - Sky upper-mid: `#24103d`
  - Sky lower-mid: `#4e1f59`
  - Horizon glow: `#b8526a` -> `#e8965a` (centered at horizon ~42% from top)
  - Cloud shadow body: `#1e1033` to `#341a4d`
  - Cloud silver lining: `#eef4ff` (crisp luminous rim)
  - Cloud warm under-bounce: `rgba(232, 150, 90, 0.28)`
  - Petal base-to-tip gradient: `#b86214` -> `#e8a317` -> `#ffd559`
  - Seed disc: `#26160c` with golden-angle (`137.508deg`) stippled seeds in `#3d2414` and `#59351e`
  - Stem/leaves: deep twilight olive `#1b2919` to `#2c4226`
- **Fluffy Silver-Lined Clouds Recipe (`src/clouds.js`)**:
  - Pre-bake each cloud onto its own offscreen canvas from 12–22 overlapping soft radial-gradient puffs arranged in a flat-bottomed, domed cumulus silhouette.
  - Pass 1 (Rim): Draw the puff cluster shifted slightly toward the sun/top-edge in `#eef4ff` (full brightness at puff edge, soft fade).
  - Pass 2 (Body): Draw the main puff cluster slightly inset in dark violet/indigo (`#24123b` -> `#381b52`) so only the outer 4–8px of Pass 1 peeks out as a glowing silver lining.
  - Pass 3 (Under-glow): Soft radial wash of warm sunset rose/amber along the flat bottom edge.
- **Anti-Slop UI Rules**:
  - No navbar, no title banner, no modal `X` buttons, no frosted-glass SaaS cards, no default system sans-serif for the note.
  - Show one faint whisper-quiet hint `"tap a sunflower"` near the bottom that fades out permanently after the first tap.

## Verification Checklist (Run after every slice)
1. Confirm zero syntax errors (`node --check` on all `.js` files).
2. Confirm no undefined references or missing exports across modules.
3. Keep diffs strictly scoped to the current slice.
