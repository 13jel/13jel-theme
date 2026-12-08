/**
 * 13jel – påskägg 🥚
 * Dator: ↑ ↑ ↓ ↓ ← → ← → B A
 * Mobil: tryck 13 gånger på footerns slogan inom 5 sekunder
 */
(() => {
  const SEQUENCE = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
  const TAPS_NEEDED = 13;
  const TAP_WINDOW_MS = 5000;
  const DROPS = 40;
  const DURATION_MS = 8000;

  let position = 0;
  let running = false;

  /* ---------- Trigger: Konami-koden ---------- */

  document.addEventListener('keydown', (event) => {
    if (event.target.closest?.('input, textarea, select, [contenteditable]')) return;

    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;

    if (key === SEQUENCE[position]) {
      position++;
    } else {
      position = key === SEQUENCE[0] ? 1 : 0;
    }

    if (position === SEQUENCE.length) {
      position = 0;
      celebrate('konami');
    }
  });

  /* ---------- Trigger: 13 tryck på sloganen ---------- */

  let taps = [];

  document.addEventListener('click', (event) => {
    if (!event.target.closest('.jel-footer__brand p')) return;

    const now = Date.now();
    taps = [...taps.filter((time) => now - time < TAP_WINDOW_MS), now];

    if (taps.length >= TAPS_NEEDED) {
      taps = [];
      celebrate('tap');
    }
  });

  /* ---------- Firandet ---------- */

  function celebrate(trigger) {
    if (running) return;
    running = true;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const layer = reduceMotion ? null : rain();
    const toast = showToast();

    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event: 'easter_egg_found', easter_egg_trigger: trigger });

    setTimeout(() => {
      layer?.remove();
      toast.classList.add('is-leaving');
      setTimeout(() => {
        toast.remove();
        running = false;
      }, 400);
    }, DURATION_MS);
  }

  function rain() {
    const layer = document.createElement('div');
    layer.className = 'jel-egg';
    layer.setAttribute('aria-hidden', 'true');

    for (let i = 0; i < DROPS; i++) {
      const drop = document.createElement('img');
      const size = 32 + Math.random() * 56;

      drop.src = window.jelEgg.image;
      drop.alt = '';
      drop.style.left = `${Math.random() * 100}%`;
      drop.style.width = `${size}px`;
      drop.style.animationDuration = `${3 + Math.random() * 3}s`;
      drop.style.animationDelay = `${Math.random() * 2}s`;
      drop.style.setProperty('--spin', `${Math.random() * 720 - 360}deg`);

      layer.appendChild(drop);
    }

    document.body.appendChild(layer);
    return layer;
  }

  function showToast() {
    const toast = document.createElement('div');
    toast.className = 'jel-egg-toast';
    toast.setAttribute('role', 'status');
    toast.innerHTML = `
      <strong>Du hittade hemligheten! 🥚</strong>
      <span>Använd koden <code>${window.jelEgg.code}</code> i kassan för 13 % rabatt.</span>
    `;
    document.body.appendChild(toast);
    return toast;
  }
})();