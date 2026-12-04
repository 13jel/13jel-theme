// 13jel – skickar köp från kassan till GTM

window.dataLayer = window.dataLayer || [];
window.dataLayer.push({ source: 'pixel' });

(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
})(window,document,'script','dataLayer','GTM-W7RBNMWL');

const toItems = (lineItems) =>
  lineItems.map((line, index) => ({
    item_id: line.variant?.sku || line.variant?.id,
    item_name: line.variant?.product?.title || line.title,
    item_variant: line.variant?.title,
    price: line.variant?.price?.amount,
    quantity: line.quantity,
    index,
  }));

analytics.subscribe('checkout_completed', (event) => {
  const checkout = event.data.checkout;

  window.dataLayer.push({ ecommerce: null });
  window.dataLayer.push({
    event: 'purchase',
    ecommerce: {
      transaction_id: checkout.order?.id || checkout.token,
      value: checkout.totalPrice?.amount,
      tax: checkout.totalTax?.amount,
      currency: checkout.currencyCode,
      items: toItems(checkout.lineItems),
    },
  });
});