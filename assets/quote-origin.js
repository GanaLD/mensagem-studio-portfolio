// Only for the optional, private attribution on an explicitly submitted quote.
(() => {
  if (!/^(www\.)?mensagemstudio\.shop$/i.test(location.hostname) || location.pathname !== '/servicos/') return;
  window.MSQuoteAttribution = () => {
    if (!document.getElementById('msAttributionConsent')?.checked) return;
    const query = new URLSearchParams(location.search);
    const fields = {};
    for (const key of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content']) {
      const value = query.get(key) || window.MSQuoteCampaign?.[key];
      if (typeof value === 'string' && /^[\p{L}\p{N} _.-]{1,100}$/u.test(value)) fields[key] = value;
    }
    for (const key of ['gclid','gbraid','wbraid']) {
      const value = query.get(key);
      if (value && /^[A-Za-z0-9_-]{8,256}$/.test(value)) {
        fields[key] = value;
        break;
      }
    }
    if (Object.keys(fields).length) return { consent: 'quote-origin-v1', ...fields };
  };
})();
