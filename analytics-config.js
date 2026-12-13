window.MS_ANALYTICS_CONFIG = Object.freeze({
  ga4MeasurementId: "G-9BYT1JY7QS",
  enabled: !/^\/wix-preview(?:\/|$)/i.test(location.pathname),
  clarityProjectId: "zf84t1xrws", // Project ID from clarity.microsoft.com; never use a GA4 ID here.
  clarityEnabled: true // Remains inactive until the Clarity project is linked.
});

(() => {
  const cfg = window.MS_ANALYTICS_CONFIG;
  const id = String(cfg.clarityProjectId || '').trim();
  if (cfg.clarityEnabled !== true || !/^[a-z0-9]{5,32}$/i.test(id)) return;
  if (!/^(www\.)?mensagemstudio\.shop$/i.test(location.hostname)) return;
  if (location.pathname.startsWith('/wix-preview/')) return;
  if (document.querySelector('script[data-ms-clarity-bootstrap]')) return;
  const script = document.createElement('script');
  script.src = '/assets/clarity-consent.js?v=20261117';
  script.async = true;
  script.dataset.msClarityBootstrap = '1';
  document.head.appendChild(script);
})();

// Load the Google Ads WhatsApp conversion handler on this entry page.
(()=>{if (!/^(www\.)?mensagemstudio\.shop$/i.test(location.hostname) || /^\/wix-preview(?:\/|$)/i.test(location.pathname)) return;if(document.querySelector('script[src*="ms-google-ads-conversion.js"]'))return;const s=document.createElement('script');s.src='/assets/ms-google-ads-conversion.js?v=20261213-protocolo';s.async=true;document.head.appendChild(s)})();

// Keep campaign context across internal links, without changing the private quote API.
(() => {
  if (!window.MS_ANALYTICS_CONFIG.enabled || !/^(www\.)?mensagemstudio\.shop$/i.test(location.hostname)) return;
  const query = new URLSearchParams(location.search);
  const keys = ['utm_source','utm_medium','utm_campaign','utm_content','utm_term'];
  const tag = query.has('gclid') || query.has('gbraid') || query.has('wbraid');
  const fields = {};
  for (const key of keys) {
    const value = query.get(key);
    if (value && /^[\p{L}\p{N} _.-]{1,100}$/u.test(value)) fields[key] = value;
  }
  if (tag) {
    fields.utm_source ||= 'google';
    fields.utm_medium ||= 'cpc';
  }
  try {
    const key = 'ms.quote.campaign';
    if (tag || Object.keys(fields).length) sessionStorage.setItem(key, JSON.stringify(fields));
    const saved = JSON.parse(sessionStorage.getItem(key) || '{}');
    window.MSQuoteCampaign = Object.fromEntries(keys.filter(k => typeof saved[k] === 'string').map(k => [k,saved[k]]));
  } catch { window.MSQuoteCampaign = fields; }
})();
