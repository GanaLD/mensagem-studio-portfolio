// Mensagem Studio: Google Ads conversion for confirmed quote registrations.
(() => {
  if (!/^(www\.)?mensagemstudio\.shop$/i.test(location.hostname) || /^\/wix-preview(?:\/|$)/i.test(location.pathname)) return;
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

  // Count a saved quote even if the WhatsApp pop-up is blocked.
  // A protocol grants access to the request. Never send it to Google.
  const seen = new Set();
  async function trackSavedQuote(protocol) {
    if (!/^MS-[A-F0-9]{32}$/.test(protocol) || seen.has(protocol)) return;
    seen.add(protocol);
    try {
      const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(protocol));
      const id = Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, '0')).join('');
      const key = 'ms.ads.quote.' + id;
      // Keep only an opaque marker across reloads. Storage can be unavailable.
      try { if (window.sessionStorage?.getItem(key) === '1') return; } catch {}
      window.gtag('event', 'conversion', {
        send_to: conversionId, transaction_id: id,
        value: 0, currency: 'BRL', transport_type: 'beacon'
      });
      try { window.sessionStorage?.setItem(key, '1'); } catch {}
    } catch { seen.delete(protocol); }
  }
  window.MSGoogleAds = { trackSavedQuote };
})();
