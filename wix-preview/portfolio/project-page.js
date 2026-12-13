(() => {
  const projects = Array.isArray(window.MENSAGEM_PROJECTS) ? window.MENSAGEM_PROJECTS : [];
  const slug = document.body.dataset.project || '';
  const project = projects.find(p => p.slug === slug);
  const app = document.querySelector('#projectApp');
  const esc = (v='') => String(v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]));
  if (!project || !app) {
    if (app) app.innerHTML = `<div class="error"><div><h1>Projeto não encontrado.</h1><p>Volte para a página de Projetos e escolha outro case.</p><a class="nav a" href="../">Projetos</a></div></div>`;
    return;
  }
  function ratioFrom(url='') {
    const m = String(url).match(/w_(\d+),h_(\d+)/i);
    if (!m) return 1.2;
    return Number(m[1]) / Math.max(1, Number(m[2]));
  }
  function mediaClass(item) {
    if (item.type === 'MODEL') return 'wide model';
    if (item.type === 'SKETCHFAB') return 'wide embed sketchfab';
    if (item.type === 'VIDEO_EMBED') {
      const aspectClass = ({'9/16':'portrait-video','4/5':'portrait-video-4-5','16/9':'landscape-video'})[item.aspect] || 'landscape-video';
      return `wide embed video-embed ${aspectClass}`;
    }
    if (item.type === 'EMBED') return 'wide embed';
    const r = ratioFrom(item.type === 'VIDEO' ? (item.poster || '') : item.url);
    if (r >= 1.55) return 'wide';
    if (r <= .82) return 'portrait';
    return '';
  }
  function videoCandidates(url='') {
    const src=String(url||'').trim();
    const m=src.match(/^(https:\/\/video\.wixstatic\.com\/video\/([^/]+))\/(?:(\d+)p\/mp4\/file\.mp4|file)$/i);
    if(!m) return src ? [src] : [];
    const base=m[1];
    const current=src;
    return [current,
      base+'/1080p/mp4/file.mp4',
      base+'/720p/mp4/file.mp4',
      base+'/480p/mp4/file.mp4',
      base+'/360p/mp4/file.mp4'
    ].filter((v,i,a)=>a.indexOf(v)===i);
  }
  function wireVideoFallbacks(root=document) {
    root.querySelectorAll('video[data-ms-video-src]').forEach(video=>{
      if(video.dataset.msVideoWired==='1') return;
      video.dataset.msVideoWired='1';
      const candidates=videoCandidates(video.dataset.msVideoSrc||video.currentSrc||video.src);
      let index=Math.max(0,candidates.indexOf(video.currentSrc||video.src));
      const tryNext=()=>{
        index++;
        if(index>=candidates.length){
          video.classList.add('ms-video-failed');
          return;
        }
        video.src=candidates[index];
        try{video.load()}catch(_){}
        if(video.autoplay) video.play().catch(()=>{});
      };
      video.addEventListener('error',tryNext);
      video.addEventListener('loadedmetadata',()=>video.classList.remove('ms-video-failed'));
    });
  }

  function detailsHTML() {
    if (!project.details?.length) return '';
    return `<div class="details">${project.details.map(d => `<div class="detail"><small>${esc(d.label)}</small>${d.link ? `<a href="${esc(d.link)}" target="_blank" rel="noopener">${esc(d.text || d.link)} ↗</a>` : `<span>${esc(d.text || '')}</span>`}</div>`).join('')}</div>`;
  }
  function caseStudyHTML() {
    const c = (window.MENSAGEM_CASE_STUDIES || {})[project.slug];
    if (!c) return '';
    const card = (label, text, wide=false) => text
      ? `<article class="case-study-card${wide ? ' case-study-card-wide' : ''}"><small>${esc(label)}</small><p>${esc(text)}</p></article>`
      : '';
    const service = c.serviceLabel && c.serviceHref
      ? `<div class="case-study-service"><div><small>Serviço relacionado</small><strong>${esc(c.serviceLabel)}</strong></div><a href="${esc(c.serviceHref)}">Conhecer serviço</a></div>`
      : '';
    return `<section class="case-study-section"><div class="wrap">
      <div class="case-study-head">
        <div><div class="eyebrow">CASE DO PROJETO</div><h2>Do briefing à entrega.</h2></div>
        <p>${esc(c.intro || '')}</p>
      </div>
      <div class="case-study-grid">
        ${card('Contexto', c.context, true)}
        ${card('Objetivo', c.objective)}
        ${card('Solução visual', c.solution)}
        ${card('Processo', c.process, true)}
        ${card('Ferramentas e técnica', c.tools)}
        ${card('Resultado', c.result)}
      </div>
      ${service}
    </div></section>`;
  }

  function itemHTML(item, index) {
    const type = item.type === 'VIDEO' || item.type === 'VIDEO_EMBED' ? 'Vídeo' : item.type === 'MODEL' || item.type === 'SKETCHFAB' ? 'Modelo 3D interativo' : item.type === 'EMBED' ? 'Conteúdo interativo' : 'Imagem';
    const mediaLabel = item.title || `${project.title} — ${type} ${String(index+1).padStart(2,'0')}`;
    let visual='';
    if (item.type === 'VIDEO') {
      visual=`<video controls muted loop playsinline preload="none" title="${esc(mediaLabel)}" aria-label="${esc(mediaLabel)}" ${item.poster ? `poster="${esc(item.poster)}"` : ''} data-ms-lazy-video="${esc(item.url)}"></video>`;
    } else if (item.type === 'VIDEO_EMBED') {
      visual=`<iframe class="project-embed" src="${esc(item.url)}" title="${esc(mediaLabel)}" loading="lazy" allow="fullscreen; autoplay; picture-in-picture; xr-spatial-tracking" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
    } else if (item.type === 'SKETCHFAB') {
      visual=`<iframe class="project-embed model-embed" src="${esc(item.url)}" title="${esc(mediaLabel)}" loading="lazy" allow="fullscreen; autoplay; picture-in-picture; xr-spatial-tracking" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>${item.poster ? `<div class="model-render-preview"><img loading="lazy" decoding="async" src="${esc(item.poster)}" alt="Render de referência de ${esc(mediaLabel)}" title="Render de referência de ${esc(mediaLabel)}"><span>Render do modelo</span></div>` : ''}`;
    } else if (item.type === 'EMBED') {
      visual=`<iframe class="project-embed" src="${esc(item.url)}" title="${esc(mediaLabel)}" loading="lazy" allow="fullscreen" referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
    } else if (item.type === 'MODEL') {
      visual=`<model-viewer camera-controls autoplay shadow-intensity="1.1" shadow-softness=".85" exposure="1.05" environment-image="neutral" interaction-prompt="auto" touch-action="pan-y" loading="lazy" src="${esc(item.url)}" ${item.poster ? `poster="${esc(item.poster)}"` : ''} alt="${esc(mediaLabel)}"></model-viewer>`;
    } else {
      visual=`<img loading="lazy" decoding="async" src="${esc(item.url)}" alt="${esc(mediaLabel)}" title="${esc(mediaLabel)}" data-lightbox>`;
    }
    const modelAction=item.type==='MODEL' ? `<a class="model-file-link" href="${esc(item.link || item.url)}" target="_blank" rel="noopener">ABRIR MODELO 3D ↗</a>` : '';
    const caption = `<div class="caption"><div><strong>${esc(mediaLabel)}</strong>${item.description ? `<p>${esc(item.description)}</p>` : ''}</div><div class="caption-meta"><small>${type} · ${String(index+1).padStart(2,'0')}</small>${modelAction}</div></div>`;
    const anchor = /^video-[a-z0-9-]+$/.test(item.anchor || '') ? ` id="${esc(item.anchor)}" tabindex="-1"` : '';
    return `<article class="media-item ${mediaClass(item)}"${anchor} role="group" aria-label="${esc(mediaLabel)}" style="transition-delay:${Math.min(index,7)*55}ms"><div class="media-visual">${visual}</div>${caption}</article>`;
  }

  // Galeria = somente mídias reais cadastradas no projeto.
  // Não sintetizar "Capa do projeto" nem criar players a partir do cover/coverVideo.
  const galleryMedia = Array.isArray(project.media) ? [...project.media] : [];

  const idx = projects.indexOf(project);
  const prev = projects[(idx - 1 + projects.length) % projects.length];
  const next = projects[(idx + 1) % projects.length];

  const whatsappMessage = encodeURIComponent(
    'Olá! Vi o projeto "' + project.title + '" no portfólio da Mensagem Studio e quero conversar sobre um trabalho nessa direção.'
  );
  const whatsappURL = 'https://wa.me/5541999999937?text=' + whatsappMessage;
  const quoteURL = '../../servicos/?orcamento=1&ref=' + encodeURIComponent(project.slug) + '&projeto=' + encodeURIComponent(project.title);

  app.innerHTML = `
    <section class="hero"><div class="wrap"><div class="hero-grid hero-grid-text">
      <div class="hero-copy">
        <div class="eyebrow">${esc(project.tag || 'Projeto')} · ${String(idx+1).padStart(2,'0')} / ${String(projects.length).padStart(2,'0')}</div>
        <h1>${esc(project.title)}</h1>
        ${project.description ? `<p class="description">${esc(project.description)}</p>` : ''}
        ${detailsHTML()}
      </div>
    </div></div></section>
    ${caseStudyHTML()}
    <section class="project-conversion"><div class="wrap">
      <div class="conversion-card">
        <div class="conversion-copy">
          <div class="eyebrow">CONTRATE A MENSAGEM STUDIO</div>
          <h2>Quer algo nessa direção?</h2>
          <p>Se este projeto combina com o que você procura, fale com o estúdio ou abra uma solicitação de orçamento usando este case como referência.</p>
        </div>
        <div class="conversion-actions">
          <a class="conversion-btn primary" href="${whatsappURL}" target="_blank" rel="noopener noreferrer">Falar no WhatsApp ↗</a>
          <a class="conversion-btn" href="${quoteURL}">Solicitar orçamento ↗</a>
        </div>
        <div class="conversion-ref"><span>Referência</span><strong>${esc(project.title)}</strong></div>
      </div>
    </div></section>
    <section class="project-nav"><div class="wrap"><div class="project-nav-grid">
      <a class="project-link" href="../${esc(prev.slug)}/"><small>← Projeto anterior</small><strong>${esc(prev.title)}</strong></a>
      <a class="project-link next" href="../${esc(next.slug)}/"><small>Próximo projeto →</small><strong>${esc(next.title)}</strong></a>
    </div></div></section>
    <section class="gallery-section"><div class="wrap">
      <div class="section-head"><div><div class="eyebrow">MÍDIAS DO PROJETO</div><h2>Galeria.</h2></div><p>${galleryMedia.length} ${galleryMedia.length===1?'mídia':'mídias'} do projeto, organizadas depois das informações.</p></div>
      <div class="media-grid">${galleryMedia.map(itemHTML).join('')}</div>
    </div></section>`;

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const revealItems = [...document.querySelectorAll('.media-item')];
  if (reduce || !('IntersectionObserver' in window)) revealItems.forEach(el => el.classList.add('in'));
  else {
    const io = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add('in'); io.unobserve(entry.target); }
    }), {threshold:.12, rootMargin:'0px 0px -5% 0px'});
    revealItems.forEach(el => io.observe(el));
  }

  wireVideoFallbacks(app);

  // Heavy gallery videos hydrate only near the viewport and pause when off-screen.
  const lazyGalleryVideos=[...app.querySelectorAll('video[data-ms-lazy-video]')];
  const hydrateGalleryVideo=(video)=>{
    if(!video || video.dataset.msHydrated==='1') return;
    const src=video.dataset.msLazyVideo;
    if(!src) return;
    video.dataset.msHydrated='1';
    video.dataset.msVideoSrc=src;
    video.src=src;
    wireVideoFallbacks(app);
    try{video.load()}catch(_){}
  };
  const playGalleryVideo=(video)=>{
    hydrateGalleryVideo(video);
    const p=video.play();
    if(p&&p.catch)p.catch(()=>{});
  };
  if(lazyGalleryVideos.length){
    if(!('IntersectionObserver' in window)){
      lazyGalleryVideos.forEach(playGalleryVideo);
    }else{
      const mediaIO=new IntersectionObserver(entries=>{
        entries.forEach(entry=>{
          const video=entry.target;
          if(entry.isIntersecting) playGalleryVideo(video);
          else if(video.dataset.msHydrated==='1') video.pause();
        });
      },{rootMargin:'500px 0px',threshold:.01});
      lazyGalleryVideos.forEach(video=>mediaIO.observe(video));
    }
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden) lazyGalleryVideos.forEach(video=>video.pause());
    });
  }

  // As mídias são renderizadas por JS; links diretos também funcionam no primeiro carregamento.
  if (project.slug === 'motion-ia-video-campanhas') {
    const findLinkedVideo = () => {
      const hash = window.location.hash;
      if (!/^#video-[a-z0-9-]+$/.test(hash)) return;
      const card = document.getElementById(hash.slice(1));
      if (!card || !app.contains(card)) return;
      card.classList.add('in');
      card.focus({preventScroll:true});
      card.scrollIntoView({block:'start', behavior:'instant'});
    };
    if (document.readyState === 'complete') requestAnimationFrame(findLinkedVideo);
    else window.addEventListener('load', findLinkedVideo, {once:true});
    window.addEventListener('hashchange', findLinkedVideo);
  }

  const lightbox = document.querySelector('#lightbox');
  const lightboxImg = lightbox?.querySelector('img');
  document.addEventListener('click', e => {
    const image = e.target.closest('[data-lightbox]');
    if (image && lightbox && lightboxImg) {
      lightboxImg.src = image.src;
      lightboxImg.alt = image.alt;
      lightbox.classList.add('open');
      document.body.style.overflow = 'hidden';
    }
    if (e.target.closest('[data-close-lightbox]') || e.target === lightbox) {
      lightbox?.classList.remove('open');
      document.body.style.overflow = '';
    }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && lightbox?.classList.contains('open')) {
      lightbox.classList.remove('open'); document.body.style.overflow='';
    }
  });
})();
