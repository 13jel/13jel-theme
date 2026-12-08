/**
 * 13jel – önskelista
 * Sparar mönstrens handles i localStorage. Alla element med
 * data-wish-handle blir knappar som lägger till/tar bort.
 */
(() => {
  const KEY = 'jel-wishlist';

  function read() {
    try {
      const list = JSON.parse(localStorage.getItem(KEY));
      return Array.isArray(list) ? list : [];
    } catch {
      return [];
    }
  }

  function write(list) {
    try {
      localStorage.setItem(KEY, JSON.stringify(list));
    } catch {}
    sync();
    document.dispatchEvent(new CustomEvent('jel:wishlist-changed', { detail: { list } }));
  }

  function remove(handle) {
    write(read().filter((item) => item !== handle));
  }

  function toggle(handle, title = '') {
    const list = read();

    if (list.includes(handle)) {
      write(list.filter((item) => item !== handle));
      return false;
    }

    write([handle, ...list]);

    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ ecommerce: null });
    window.dataLayer.push({
      event: 'add_to_wishlist',
      ecommerce: {
        currency: window.Shopify?.currency?.active ?? 'SEK',
        items: [{ item_id: handle, item_name: title }],
      },
    });

    return true;
  }

  /**
   * Uppdaterar alla hjärtan, knappar och räknaren i headern.
   */
  function sync() {
    const list = read();

    document.querySelectorAll('[data-wish-handle]').forEach((button) => {
      const saved = list.includes(button.dataset.wishHandle);
      const title = button.dataset.wishTitle || 'mönstret';

      button.setAttribute('aria-pressed', String(saved));
      button.setAttribute(
        'aria-label',
        saved ? `Ta bort ${title} från önskelistan` : `Spara ${title} i önskelistan`
      );

      const text = button.querySelector('[data-wish-text]');
      if (text) text.textContent = saved ? 'Sparad i önskelistan' : 'Spara i önskelistan';
    });

    document.querySelectorAll('.jel-wish-count').forEach((badge) => {
      badge.textContent = list.length;
      badge.hidden = list.length === 0;
    });
  }

  document.addEventListener('click', (event) => {
    const button = event.target.closest('[data-wish-handle]');
    if (!button) return;

    event.preventDefault();
    const added = toggle(button.dataset.wishHandle, button.dataset.wishTitle);

    if (added) {
      button.classList.remove('is-popping');
      void button.offsetWidth; // starta om animationen
      button.classList.add('is-popping');
    }
  });

  // Synka om listan ändras i en annan flik
  window.addEventListener('storage', (event) => {
    if (event.key === KEY) {
      sync();
      document.dispatchEvent(new CustomEvent('jel:wishlist-changed', { detail: { list: read() } }));
    }
  });

  window.jelWishlist = { read, remove, toggle, sync };
  sync();
})();