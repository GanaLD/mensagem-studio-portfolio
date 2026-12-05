// Mensagem Studio: Google Ads conversion for WhatsApp contact clicks.
(() => {
  if (window.__MS_GOOGLE_ADS_CONVERSION__) return;
  window.__MS_GOOGLE_ADS_CONVERSION__ = true;
  const googleAdsId = 'AW-18543181277';
  const conversionId = 'AW-18543181277/y2G4CJ36v7odEN37iYpF';

  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };

  if (!document.querySelector('script[src*="googletagmanager.com/gtag/js"]')) {
    const tag = document.createElement('script');
    tag.async = true;
    tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(googleAdsId);
    tag.dataset.msGoogleAds = '1';
    document.head.appendChild(tag);
  }

  window.gtag('js', new Date());
  window.gtag('config', googleAdsId);

  const trackWhatsApp = () => {
    window.gtag('event', 'conversion', {
      send_to: conversionId,
      value: 0,
      currency: 'BRL',
      transport_type: 'beacon'
    });
  };
  window.MSGoogleAds = { trackWhatsApp };

  document.addEventListener('click', (event) => {
    const link = event.target.closest?.('a[href]');
    if (!link) return;

    let url;
    try {
      url = new URL(link.href, location.href);
    } catch (_) {
      return;
    }

    if (!/(^|\.)wa\.me$|whatsapp\.com$/i.test(url.hostname)) return;

    trackWhatsApp();
  }, true);
})();
