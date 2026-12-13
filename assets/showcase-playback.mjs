const MAGO = 'G_2jdXfXxiI';
const DERMACAST = 'XVL_ToV0-uY';
const INSTITUCIONAL = 'motors-vans-institucional';
const YOUTUBE = 'https://www.youtube.com';
const TITLES = {
  [MAGO]: 'Processo criativo: Mago na Floresta',
  [DERMACAST]: 'Dermacast — Mensagem Studio',
  [INSTITUCIONAL]: 'Institucional Motors Vans'
};
const VIDEO = {
  [MAGO]: {
    src: 'https://video.wixstatic.com/video/ef8a3a_1fb5082116104ec08b7e3a25b0f17011/720p/mp4/file.mp4',
    poster: 'https://static.wixstatic.com/media/ef8a3a_1fb5082116104ec08b7e3a25b0f17011f000.jpg/v1/fill/w_1280,h_720,al_c/ef8a3a_1fb5082116104ec08b7e3a25b0f17011f000.jpg'
  },
  [INSTITUCIONAL]: {
    src: 'https://video.wixstatic.com/video/ef8a3a_cb8012857e1149e08ee02383f47e2fa3/file',
    poster: 'https://static.wixstatic.com/media/ef8a3a_cb8012857e1149e08ee02383f47e2fa3f000.jpg/v1/fill/w_1900,h_1080,al_c/ef8a3a_cb8012857e1149e08ee02383f47e2fa3f000.jpg'
  }
};
const section = document.querySelector('#processo-criativo[data-showcase-default]');
if (section) initShowcase(section);

function initShowcase(section) {
  const stage = section.querySelector('.stage-main');
  const tabs = section.querySelector('#ytTabs');
  const frame = stage?.querySelector('#ytFrame');
  const buttons = [...(tabs?.querySelectorAll('button[data-yt], button[data-video]') || [])];
  const initial = section.dataset.showcaseDefault;
  if (!stage || !frame || !buttons.length || !TITLES[initial]) return;

  const wantsReducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const failed = new Set();
  const natives = new Map();
  let selected = initial;
  let player = null;
  let frameKey = null;
  let frameAuto = false;
  let frameShowing = false;
  let youtubeInterrupted = false;
  let youtubeAutoAttempts = 0;
  let ratio = 0;
  let pending = null;
  let started = false;
  let autoplayBlocked = false;
  let manuallySelected = false;

  frame.referrerPolicy = 'strict-origin-when-cross-origin';
  frame.loading = 'eager'; // Its src is still deferred; once assigned, load without a second lazy gate.
  frame.style.display = 'none';

  const buttonKey = button => button.dataset.yt || button.dataset.video;
  function updateTabs() {
    for (const button of buttons) {
      const active = buttonKey(button) === selected;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    }
  }

  function fullscreenActive() {
    const element = document.fullscreenElement || document.webkitFullscreenElement;
    return Boolean(element && stage.contains(element)) || Boolean(player?.element.webkitDisplayingFullscreen);
  }

  function inView() {
    return !document.hidden && ratio > 0.5;
  }

  function postToPlayer(func, args = []) {
    if (!frameKey) return;
    frame.contentWindow?.postMessage(JSON.stringify({event: 'command', func, args, id: frame.id}), YOUTUBE);
  }

  frame.addEventListener('load', () => {
    if (!frameKey) return;
    frame.contentWindow?.postMessage(JSON.stringify({event: 'listening', id: frame.id}), YOUTUBE);
    postToPlayer('addEventListener', ['onStateChange']);
    if ((document.hidden || !ratio || !frameShowing) && !fullscreenActive()) postToPlayer('pauseVideo');
  });

  window.addEventListener('message', event => {
    if (event.origin !== YOUTUBE || event.source !== frame.contentWindow || !frameShowing || frameKey !== initial) return;
    if (typeof event.data !== 'string') return;
    let message;
    try { message = JSON.parse(event.data); } catch { return; }
    const info = message?.info;
    if ((message?.event === 'onStateChange' && info === 1) ||
        (['initialDelivery', 'infoDelivery'].includes(message?.event) && (info?.playerState === 1 || Number(info?.currentTime) > 0))) {
      started = true;
      youtubeInterrupted = false;
    }
  });

  function showYoutube(key, autoplay) {
    if (player) {
      player.element.pause();
      player.element.style.display = 'none';
    }
    frameShowing = true;
    frame.style.display = 'block';
    frame.title = TITLES[key];
    // Only replace the iframe on a different selection or upgrade a not-yet-started
    // embed. Keeping it otherwise preserves its manual controls and playback position.
    const retry = autoplay && key === initial && !manuallySelected && !started &&
      youtubeInterrupted && youtubeAutoAttempts < 2;
    if (frameKey !== key || (autoplay && !frameAuto) || retry) {
      if (autoplay && key === initial && !manuallySelected) youtubeAutoAttempts++;
      youtubeInterrupted = false;
      const params = new URLSearchParams({
        rel: '0', playsinline: '1', enablejsapi: '1',
        origin: location.origin, mute: '1', autoplay: autoplay ? '1' : '0'
      });
      frameKey = key;
      frameAuto = autoplay;
      frame.src = `${YOUTUBE}/embed/${key}?${params}`;
    }
  }

  function showNative(key) {
    postToPlayer('pauseVideo');
    frameShowing = false;
    frame.style.display = 'none';
    if (player?.key !== key && player) {
      player.element.pause();
      player.element.style.display = 'none';
    }
    if (natives.has(key)) {
      player = natives.get(key);
      player.element.style.display = 'block';
      return player;
    }
    const element = document.createElement('video');
    element.id = key === MAGO ? 'creativeMagoVideo' : 'motionInstitutionalVideo';
    element.controls = true;
    element.defaultMuted = true;
    element.muted = true;
    element.playsInline = true;
    element.setAttribute('muted', '');
    element.setAttribute('playsinline', '');
    element.setAttribute('aria-label', TITLES[key]);
    element.preload = 'metadata';
    element.poster = VIDEO[key].poster;
    Object.assign(element.style, {
      display: 'block', width: '100%', height: '100%', minHeight: '0',
      objectFit: 'contain', background: '#000'
    });
    player = {key, element};
    natives.set(key, player);
    element.addEventListener('error', () => {
      failed.add(key);
      if (key !== MAGO || selected !== MAGO || player?.element !== element) return;
      // A failed warm-up must not load the third party before the viewer arrives.
      if (!inView() && !manuallySelected) return;
      const autoplay = !wantsReducedMotion.matches && inView() && !autoplayBlocked;
      showYoutube(MAGO, autoplay);
    });
    frame.before(element);
    element.src = VIDEO[key].src;
    return player;
  }

  function showSelected(autoplay = false) {
    const key = selected;
    if (!VIDEO[key] || (key === MAGO && failed.has(key))) {
      showYoutube(key, autoplay);
      return;
    }
    const current = showNative(key);
    if (!autoplay || pending?.current === current) return;
    // A denied autoplay must not cause an automatic retry loop or override a
    // manual pause. A scroll/visibility interruption before playback may retry.
    const attempt = {current};
    pending = attempt;
    current.element.play().then(() => {
      if (pending !== attempt || selected !== key) return;
      pending = null;
      if (key === initial) started = true;
    }).catch(error => {
      if (pending !== attempt) return;
      pending = null;
      if (selected !== key) return;
      if (error?.name === 'NotAllowedError' && key === initial) autoplayBlocked = true;
      if (error?.name === 'NotSupportedError' && key === MAGO) {
        failed.add(MAGO);
        if (inView() || manuallySelected) {
          showYoutube(MAGO, inView() && !wantsReducedMotion.matches);
        }
      }
    });
  }

  function syncPlayback() {
    if (fullscreenActive()) return;
    if (document.hidden || !ratio) {
      if (player) {
        pending = null;
        player.element.pause();
      }
      if (frameShowing && frameAuto && frameKey === initial && !started) youtubeInterrupted = true;
      postToPlayer('pauseVideo');
      return;
    }
    if (manuallySelected || started || ratio <= 0.5) return;
    const autoplay = !wantsReducedMotion.matches && !autoplayBlocked;
    showSelected(autoplay);
  }

  updateTabs();
  tabs.addEventListener('click', event => {
    const button = event.target.closest('button[data-yt], button[data-video]');
    if (!button || !buttons.includes(button)) return;
    if (selected !== buttonKey(button)) pending = null;
    selected = buttonKey(button);
    manuallySelected = true;
    updateTabs();
    showSelected(true);
  });

  if ('IntersectionObserver' in window) {
    // Warm only native metadata when approaching; never load the YouTube
    // iframe just to warm it. Its first request at half visibility can autoplay.
    if (initial === MAGO) {
      const prepare = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting || document.hidden || selected !== MAGO || failed.has(MAGO)) return;
        if (!player) showNative(MAGO);
        prepare.disconnect();
      }, {rootMargin: '260px 0px'});
      prepare.observe(stage);
    }
    new IntersectionObserver(([entry]) => {
      ratio = entry.intersectionRatio;
      syncPlayback();
    }, {threshold: [0, 0.01, 0.5, 0.51, 1]}).observe(stage);
  } else {
    const updateRatio = () => {
      const rect = stage.getBoundingClientRect();
      const visibleWidth = Math.max(0, Math.min(innerWidth, rect.right) - Math.max(0, rect.left));
      const visibleHeight = Math.max(0, Math.min(innerHeight, rect.bottom) - Math.max(0, rect.top));
      ratio = rect.width && rect.height ? visibleWidth * visibleHeight / (rect.width * rect.height) : 0;
      syncPlayback();
    };
    addEventListener('scroll', updateRatio, {passive: true});
    addEventListener('resize', updateRatio, {passive: true});
    updateRatio();
  }
  document.addEventListener('visibilitychange', syncPlayback);
}
