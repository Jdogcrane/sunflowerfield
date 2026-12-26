/**
 * Manages the minimal HUD and warm vellum compliment note card:
 * - Quiet "Tap a sunflower to pick it" hint fading out permanently after first pick
 * - Subtle "1 / 10" counter appearing after the first pick
 * - Cream torn-paper note reveal/dismiss (tap anywhere to return to the field)
 */
export function createUI({ compliments, onDismiss }) {
  const noteBackdrop = document.getElementById('note-backdrop');
  const noteText = document.getElementById('note-text');
  const hudHint = document.getElementById('hud-hint');
  const hudCounter = document.getElementById('hud-counter');

  const total = compliments.length;
  const pickedSet = new Set();
  const flowerComplimentMap = new Map();
  let nextComplimentIdx = 0;
  let hasEverPicked = false;
  let isOpen = false;

  function getComplimentForFlower(flowerIndex) {
    if (flowerComplimentMap.has(flowerIndex)) {
      return flowerComplimentMap.get(flowerIndex);
    }
    const text = compliments[nextComplimentIdx % total];
    nextComplimentIdx++;
    flowerComplimentMap.set(flowerIndex, text);
    return text;
  }

  function updateCounter() {
    if (!hasEverPicked) return;
    hudCounter.textContent = `${Math.min(pickedSet.size, total)} / ${total}`;
    hudCounter.classList.add('visible');
  }

  function showNote(flowerIndex, { instant = false } = {}) {
    hasEverPicked = true;
    pickedSet.add(flowerIndex);
    hudHint.classList.add('hidden');

    noteText.textContent = getComplimentForFlower(flowerIndex);
    updateCounter();

    if (instant) {
      document.body.classList.add('no-transitions');
    }
    document.body.classList.add('note-open');
    noteBackdrop.setAttribute('aria-hidden', 'false');
    isOpen = true;

    if (instant) {
      // Force layout then restore transitions for later interactions
      void document.body.offsetHeight;
      requestAnimationFrame(() => document.body.classList.remove('no-transitions'));
    }
  }

  function hideNote() {
    if (!isOpen) return;
    isOpen = false;
    document.body.classList.remove('note-open');
    noteBackdrop.setAttribute('aria-hidden', 'true');
    if (typeof onDismiss === 'function') onDismiss();
  }

  // Tapping anywhere on the backdrop (including the note itself) dismisses gracefully
  noteBackdrop.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    hideNote();
  });

  // Also allow Escape key for desktop accessibility
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isOpen) {
      hideNote();
    }
  });

  return {
    showNote,
    hideNote,
    get isOpen() {
      return isOpen;
    },
    get pickedCount() {
      return pickedSet.size;
    },
  };
}
