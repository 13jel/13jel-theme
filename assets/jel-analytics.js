/**
 * 13jel – analys
 * 1. Kopplar Shopifys cookiebanner till Google Consent Mode
 * 2. Skickar add_to_cart och begin_checkout till dataLayer
 */

window.dataLayer = window.dataLayer || [];
function gtag() { dataLayer.push(arguments); }

/* ---------- 1. Samtycke ---------- */

function jelUpdateConsent() {
  const privacy = window.Shopify?.customerPrivacy;
  if (!privacy) return;

  const analytics = privacy.analyticsProcessingAllowed() ? 'granted' : 'denied';
  const marketing = privacy.marketingAllowed() ? 'granted' : 'denied';

  gtag('consent', 'update', {
    analytics_storage: analytics,
    ad_storage: marketing,
    ad_user_data: marketing,
    ad_personalization: marketing,
  });
}

window.Shopify?.loadFeatures?.(
  [{ name: 'consent-tracking-api', version: '0.1' }],
  (error) => {
    if (!error) jelUpdateConsent();
  }
);

document.addEventListener('visitorConsentCollected', jelUpdateConsent);

/* ---------- 2. Klickhändelser ---------- */

function pushAddToCart(variantId) {
  const item = window.jelVariants?.[variantId];
  if (!item) return;

  dataLayer.push({ ecommerce: null });
  dataLayer.push({
    event: 'add_to_cart',
    ecommerce: {
      currency: window.jelCurrency,
      value: item.price,
      items: [{ ...item, quantity: 1 }],
    },
  });
}

/**
 * Pushar en händelse och kör callback när GTM är klar,
 * eller efter max 800 ms om GTM är blockerat.
 */
function jelPushThen(payload, callback) {
  let done = false;
  const finish = () => {
    if (done) return;
    done = true;
    callback();
  };

  dataLayer.push({ ecommerce: null });
  dataLayer.push({ ...payload, eventCallback: finish, eventTimeout: 800 });
  setTimeout(finish, 800);
}

// Minicarten lägger till utan att ladda om sidan och meddelar när det är klart
document.addEventListener('jel:cart-added', (event) => {
  pushAddToCart(event.detail.variantId);
});

document.addEventListener('submit', (event) => {
  const form = event.target;
  if (form.dataset.jelTracked) return;

  // Lägg i varukorgen utan minicart (t.ex. om JavaScript för minicarten saknas)
  if (form.matches('.jel-license-form') && window.jelVariants) {
    if (customElements.get('jel-cart-drawer')) return; // minicarten sköter det

    const id = form.querySelector('input[name="id"]:checked, input[type="hidden"][name="id"]')?.value;
    if (!window.jelVariants[id]) return;

    event.preventDefault();
    form.dataset.jelTracked = 'true';

    const item = window.jelVariants[id];
    jelPushThen(
      {
        event: 'add_to_cart',
        ecommerce: {
          currency: window.jelCurrency,
          value: item.price,
          items: [{ ...item, quantity: 1 }],
        },
      },
      () => form.submit()
    );
  }

  // Till kassan (varukorgssidan)
  if (form.matches('.jel-cart') && window.jelCartItems) {
    event.preventDefault();
    form.dataset.jelTracked = 'true';

    // form.submit() skickar inte med knappens name, så lägg till det manuellt
    const checkout = document.createElement('input');
    checkout.type = 'hidden';
    checkout.name = 'checkout';
    checkout.value = '1';
    form.appendChild(checkout);

    jelPushThen(
      {
        event: 'begin_checkout',
        ecommerce: {
          currency: window.jelCurrency,
          value: window.jelCartValue,
          items: window.jelCartItems,
        },
      },
      () => form.submit()
    );
  }
});