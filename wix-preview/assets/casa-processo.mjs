// Preview host: the original House viewer and camera path, outside the hero.
const house=document.querySelector('[data-casa-processo]');
if(house){
  const stage=house.querySelector('.ms-processo-casa-stage');
  const frame=house.querySelector('iframe');
  const poster=house.querySelector('.ms-processo-casa-poster');
  const copy=house.querySelector('.ms-processo-casa-copy');
  const status=house.querySelector('[data-casa-status]');
  const start=house.querySelector('[data-casa-start]');
  const walk=house.querySelector('[data-casa-walk]');
  const stop=house.querySelector('[data-casa-stop]');
  const next=house.querySelector('[data-casa-next]');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const origin=location.origin;
  const state={loaded:false,visual:false,ready:false,cinematic:false,exploring:false,active:false,progress:0,blocked:false,error:false,playerError:false};
  let raf=0,last='',zone=false;
  const clamp=x=>Math.max(0,Math.min(1,x));
  function setStatus(text){if(status.textContent!==text)status.textContent=text;}
  function boot(){
    if(state.loaded&&!state.error)return;
    Object.assign(state,{loaded:true,error:false,visual:false,ready:false,blocked:false,playerError:false});
    last='';start.hidden=true;poster.style.opacity='1';frame.style.opacity='0';
    setStatus('Preparando o percurso da Casa…');
    frame.src=frame.dataset.src;
  }
  function stopExploring(focus=false){
    if(!state.exploring)return;
    state.exploring=false;
    if(focus)walk.focus({preventScroll:true});
    else frame.blur();
    schedule();
  }
  function sync(){
    raf=0;
    if(!zone&&!state.active&&!state.exploring)return;
    const top=house.getBoundingClientRect().top;
    const travel=Math.max(1,house.offsetHeight-stage.offsetHeight);
    // An ordinary sticky scene: its camera follows scroll without intercepting it.
    const fraction=clamp(-top/travel);
    const active=top<stage.offsetHeight*.60&&top+house.offsetHeight>stage.offsetHeight*.44&&!document.hidden;
    if(state.exploring&&(!active||fraction<.68&&!reduced.matches))stopExploring();
    state.active=active;
    state.progress=reduced.matches?1:state.exploring?1:clamp(fraction/.78);
    const key=[state.active,state.progress.toFixed(5),state.exploring].join(':');
    if(state.visual&&last!==key){
      frame.contentWindow?.postMessage({type:'MS_CASA_HERO_STATE',active:state.active,progress:state.progress,explore:state.exploring},origin);
      last=key;
    }
    const canWalk=state.visual&&state.ready&&!state.cinematic&&state.progress>=.995&&active&&!state.exploring;
    walk.hidden=!canWalk&&!state.playerError;
    walk.textContent=state.playerError?'Tentar a exploração novamente':'Andar no ambiente';
    stop.hidden=!state.exploring;
    stage.classList.toggle('is-exploring',state.exploring);
    frame.tabIndex=state.exploring?0:-1;
    frame.setAttribute('aria-hidden',String(!state.exploring));
  }
  function schedule(){if(!raf)raf=requestAnimationFrame(sync);}
  function paint(){
    if(!state.visual)return;
    if(window.gsap&&!reduced.matches){
      window.gsap.to(frame,{opacity:1,duration:.55,ease:'power1.out',overwrite:true});
      window.gsap.to(poster,{opacity:0,duration:.62,ease:'power1.out',overwrite:true});
    }else{frame.style.opacity='1';poster.style.opacity='0';}
  }
  function prime(event){
    if(!state.loaded||state.error){boot();schedule();return;}
    try{const film=frame.contentWindow?.__houseCinematic;if(film?.prime){film.prime({fromGesture:event.isTrusted});return;}}catch{}
    frame.contentWindow?.postMessage({type:'MS_CASA_HERO_PRIME'},origin);
  }
  start.addEventListener('click',prime);
  walk.addEventListener('click',()=>{
    if(state.playerError){
      state.playerError=false;walk.hidden=true;setStatus('Preparando personagem…');
      frame.contentWindow?.postMessage({type:'MS_CASA_HERO_RETRY_PLAYER'},origin);return;
    }
    if(!state.visual||!state.ready||state.cinematic||state.progress<.995)return;
    state.exploring=true;sync();frame.focus({preventScroll:true});
  });
  stop.addEventListener('click',()=>stopExploring(true));
  next.addEventListener('click',()=>stopExploring());
  addEventListener('keydown',e=>{if(e.key==='Escape'&&state.exploring)stopExploring(true);});
  addEventListener('message',e=>{
    if(e.origin!==origin||e.source!==frame.contentWindow)return;
    const data=e.data;
    switch(data?.type){
      case 'MS_CASA_HERO_CAPABILITIES': state.cinematic=data.cinematicOnly===true;break;
      case 'MS_CASA_HERO_MEDIA_BLOCKED':
        state.blocked=data.gestureRequired===true;
        start.hidden=!state.blocked;
        start.textContent='Iniciar percurso';
        if(state.blocked)setStatus('Toque para liberar o percurso de vídeo.');
        break;
      case 'MS_CASA_HERO_LOAD':
        if(!state.blocked&&(!state.visual||data.phase==='player')){
          const label=typeof data.label==='string'&&data.label?data.label:'Preparando percurso…';
          setStatus(Math.round(clamp((Number(data.progress)||0)/100)*100)+'% · '+label);
        }break;
      case 'MS_CASA_HERO_VISUAL_READY':
        state.visual=true;state.blocked=false;state.error=false;last='';start.hidden=true;
        setStatus(state.cinematic?'Percurso cinematográfico · role para acompanhar':'Role para percorrer a Casa');
        paint();break;
      case 'MS_CASA_HERO_READY':
        state.ready=true;state.playerError=false;
        setStatus(state.cinematic?'Percurso cinematográfico · role para acompanhar':'W/A/S/D para andar · mouse para olhar · Esc para sair');
        break;
      case 'MS_CASA_HERO_PLAYER_ERROR':
        state.ready=false;state.playerError=true;stopExploring();setStatus('O passeio continua disponível. Você pode tentar os controles novamente.');break;
      case 'MS_CASA_HERO_ERROR':
        state.error=true;state.visual=false;state.ready=false;state.playerError=false;stopExploring();
        window.gsap?.killTweensOf([frame,poster]);frame.style.opacity='0';poster.style.opacity='1';start.hidden=false;
        start.textContent='Tentar novamente';setStatus('O ambiente demorou a abrir. Você pode tentar novamente ou continuar pela página.');break;
      case 'MS_CASA_HERO_EXIT': stopExploring(true);break;
      case 'MS_CASA_HERO_SCROLL':
        if(state.exploring&&Number.isFinite(Number(data.deltaY)))window.scrollBy({top:Math.max(-1600,Math.min(1600,Number(data.deltaY))),behavior:'instant'});
        break;
      default:return;
    }
    schedule();
  });
  if('IntersectionObserver' in window){
    const io=new IntersectionObserver(entries=>{
      zone=entries.some(e=>e.isIntersecting);
      if(zone&&!reduced.matches&&!navigator.connection?.saveData)boot();
      schedule();
    },{rootMargin:'440px 0px'});
    io.observe(house);
  }else{zone=true;}
  addEventListener('scroll',schedule,{passive:true});
  addEventListener('resize',schedule,{passive:true});
  document.addEventListener('visibilitychange',schedule);
  requestAnimationFrame(()=>{if(window.gsap&&!reduced.matches)window.gsap.from(copy,{opacity:0,y:12,duration:.55,clearProps:'opacity,transform'});});
  start.hidden=false;
  // Read-only health signal for preview diagnostics; no global input hooks.
  window.MSCasaProcesso={metrics:()=>({...state})};
}
