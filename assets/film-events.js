// Standalone pages do not load global-ui.js.
(() => {
  const config = window.MS_ANALYTICS_CONFIG;
  if (!config?.enabled || !config.ga4MeasurementId || !/^(www\.)?mensagemstudio\.shop$/i.test(location.hostname)) return;
  const id = config.ga4MeasurementId;
  window.dataLayer ||= [];
  window.gtag ||= function () { window.dataLayer.push(arguments); };
  if (!document.querySelector('script[src*="googletagmanager.com/gtag/js"]')) {
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(id);
    document.head.append(script);
    window.gtag('js', new Date());
  }
  window.gtag('config', id);
  const track = (name, params) => window.gtag('event', name, { ...params, send_to: id });
  for (const video of document.querySelectorAll('video')) {
    const video_title = video.autoplay ? 'Motion Transitions' : video.classList.contains('landscape') ? 'Dragão' : 'Helicóptero';
    const info = { video_title, autoplay: video.autoplay };
    video.addEventListener('playing', () => track('video_start', info), { once: true });
    video.addEventListener('volumechange', () => {
      if (!video.muted && video.volume > 0) track('video_sound_on', info);
    });
    // Looped previews don't emit ended. Record the threshold only once.
    function progress() {
      if (video.currentTime >= video.duration * 0.9) {
        video.removeEventListener('timeupdate', progress);
        track('video_progress', { ...info, video_percent: 90 });
      }
    }
    video.addEventListener('timeupdate', progress);
  }
  document.querySelector('a.download')?.addEventListener('click', event => {
    const version = event.currentTarget.pathname.match(/Motion-Transitions-(\d+\.\d+\.\d+)\.exe$/i)?.[1];
    track('installer_download_click', { product: 'Motion Transitions', ...(version ? { version } : {}) });
  });
  // Direct WhatsApp links are handled once by analytics-config.js.
})();
