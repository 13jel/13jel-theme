/**
 * <jel-cart-drawer>
 * Minivarukorg som öppnas när man lägger till ett mönster
 * eller klickar på varukorgen i headern.
 *
 * Cart AJAX API lägger till och tar bort, och
 * Section Rendering API skickar tillbaka panelens nya HTML i samma svar.
 */

const SECTION_ID = 'jel-cart-drawer';
const ROOT = window.Shopify?.routes?.root ?? '/';

class JelCartDrawer extends HTMLElement {
  connectedCallback() {
    this.dialog = this.querySelector('dialog');

    // Stäng med knappar och klick på bakgrunden
    this.addEventListener('click', (event) => {
      if (event.target.closest('[data-close]') || event.target === this.dialog) {
        this.close();
      }

      const remove = event.target.closest('[data-remove]');
      if (remove) this.remove(remove.dataset.remove);
    });

    // Lägg i varukorgen på produktsidan
    document.querySelectorAll('form.jel-license-form').forEach((form) => {
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        this.add(form);
      });
    });

    // Varukorgsikonen i headern (utom på själva varukorgssidan)
    document.querySelectorAll('.jel-header__cart').forEach((link) => {
      link.addEventListener('click', (event) => {
        if (location.pathname === `${ROOT}cart`) return;
        event.preventDefault();
        this.open();
      });
    });
  }

  /* ---------- Öppna och stäng ---------- */

  open() {
    if (!this.dialog.open) this.dialog.showModal();
  }

  close() {
    this.dialog.close();
    this.setNotice('');
  }

  setNotice(text) {
    const notice = this.querySelector('[data-notice]');
    if (notice) notice.textContent = text;
  }

  setBusy(busy) {
    this.setAttribute('aria-busy', String(busy));
  }

  /* ---------- Lägg till ---------- */

  variantIdsInCart() {
    return [...this.querySelectorAll('[data-variant-id]')].map((el) => el.dataset.variantId);
  }

  async add(form) {
    const variantId = form.querySelector('input[name="id"]:checked, input[type="hidden"][name="id"]')?.value;
    if (!variantId) return;

    // En digital licens behövs bara en gång
    if (this.variantIdsInCart().includes(variantId)) {
      this.open();
      this.setNotice('Mönstret med den licensen finns redan i varukorgen.');
      return;
    }

    const button = form.querySelector('[type="submit"]');
    const label = button.textContent;
    button.disabled = true;
    button.textContent = 'Lägger till…';

    try {
      const response = await fetch(`${ROOT}cart/add.js`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          items: [{ id: Number(variantId), quantity: 1 }],
          sections: SECTION_ID,
          sections_url: location.pathname,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.description || data.message || 'Kunde inte lägga till mönstret.');
      }

      this.render(data.sections?.[SECTION_ID]);
      this.open();
      this.setNotice('Tillagt i varukorgen!');

      document.dispatchEvent(new CustomEvent('jel:cart-added', { detail: { variantId } }));
    } catch (error) {
      this.open();
      this.setNotice(error.message);
    } finally {
      button.disabled = false;
      button.textContent = label;
    }
  }

  /* ---------- Ta bort ---------- */

  async remove(key) {
    this.setBusy(true);

    try {
      const response = await fetch(`${ROOT}cart/change.js`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          id: key,
          quantity: 0,
          sections: SECTION_ID,
          sections_url: location.pathname,
        }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.description || 'Kunde inte ta bort mönstret.');

      this.render(data.sections?.[SECTION_ID]);
    } catch (error) {
      this.setNotice(error.message);
    } finally {
      this.setBusy(false);
    }
  }

  /* ---------- Rita om ---------- */

  render(sectionHtml) {
    if (!sectionHtml) return;

    const html = new DOMParser().parseFromString(sectionHtml, 'text/html');
    const newInner = html.querySelector('[data-drawer-inner]');
    const newDialog = html.querySelector('dialog');

    // Byt bara innehållet, så att panelen förblir öppen
    if (newInner) {
      this.querySelector('[data-drawer-inner]').replaceWith(newInner);
    }

    if (newDialog) {
      const count = Number(newDialog.dataset.cartCount) || 0;
      this.dialog.dataset.cartCount = count;
      this.updateHeaderCount(count);
    }
  }

  updateHeaderCount(count) {
    document.querySelectorAll('.jel-header__cart').forEach((link) => {
      let badge = link.querySelector('.jel-header__count');

      if (count > 0) {
        if (!badge) {
          badge = document.createElement('span');
          badge.className = 'jel-header__count';
          link.appendChild(badge);
        }
        badge.textContent = count;
      } else {
        badge?.remove();
      }

      link.setAttribute('aria-label', `Varukorg, ${count} mönster`);
    });
  }
}

if (!customElements.get('jel-cart-drawer')) {
  customElements.define('jel-cart-drawer', JelCartDrawer);
}