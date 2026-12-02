// Preview host: same House, same HeroScroll entrance and guided camera, in its own section.
const house=document.querySelector('[data-casa-processo]');
if(house){
  const stage=house.querySelector('.ms-processo-casa-stage'), frame=stage.querySelector('iframe');
  const copy=stage.querySelector('.ms-processo-casa-copy');
  const status=copy.querySelector('[data-casa-status]'), start=copy.querySelector('[data-casa-start]');
  const walk=copy.querySelector('[data-casa-walk]'), stop=copy.querySelector('[data-casa-stop]');
  const retryPlayer=document.createElement('button');
  retryPlayer.type='button';retryPlayer.hidden=true;
  retryPlayer.dataset.casaRetryPlayer='';
  retryPlayer.textContent='Tentar a exploração novamente';
  walk.before(retryPlayer);
  // Keep recovery in the actions row; only the actual walk action belongs at center stage.
  stage.insertBefore(walk,copy);
  const next=copy.querySelector('[data-casa-next]'), replay=copy.querySelector('[data-casa-replay]');
  const gate=stage.querySelector('[data-casa-gate]'), gateText=gate.querySelector('[data-casa-gate-detail]');
  const meter=gate.querySelector('progress'), instructions=copy.querySelector('[data-casa-instructions]');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)'), origin=location.origin;
  const clamp=x=>Math.max(0,Math.min(1,x));
  const state={loaded:false,visual:false,ready:false,cinematic:false,exploring:false,active:false,progress:0,entryProgress:0,blocked:false,error:false,playerError:false,loadProgress:0,entryEngine:'css'};
  let raf=0,last='',zone=false,entry=null,entryAnchor=null,entered=false,activation=0,frameTimer=0;
  function setStatus(text){if(status.textContent!==text)status.textContent=text;}
  function setGate(text,n=null){
    if(gateText.textContent!==text)gateText.textContent=text;
    if(n!==null){meter.value=clamp(Number(n)/100)*100;state.loadProgress=meter.value;}
  }
  function renderEntry(value){
    if(reduced.matches){frame.style.transform='none';return;}
    if(!entry&&window.gsap){
      entry=window.gsap.timeline({paused:true}).fromTo(frame,{y:0,yPercent:100},{y:0,yPercent:0,duration:1,ease:'none'},0);
      state.entryEngine='gsap';
    }
    if(entry)entry.progress(value,true);
    else frame.style.transform=`translateY(${(1-value)*100}%)`;
  }
  function boot(){
    if(state.loaded&&!state.error)return;
    Object.assign(state,{loaded:true,error:false,visual:false,ready:false,blocked:false,playerError:false,cinematic:false,loadProgress:0});
    clearTimeout(frameTimer);activation++;
    const current=activation;
    // Covers module and auxiliary fetch startup; an active model stream has its own idle recovery.
    frameTimer=setTimeout(()=>{
      if(current===activation&&!state.visual&&!state.error&&state.loadProgress===0)fail('A conexão não iniciou o carregamento.');
    },45000);
    entered=false;entryAnchor=null;last='';start.hidden=true;frame.style.opacity='0';
    setGate('Conectando ao visualizador 3D…',0);
    frame.src=frame.dataset.src;
    schedule();
  }
  function fail(message){
    clearTimeout(frameTimer);
    Object.assign(state,{error:true,visual:false,ready:false,playerError:false,blocked:false});
    stopExploring();frame.removeAttribute('src');frame.style.opacity='0';
    start.hidden=false;start.textContent='Tentar novamente';
    setGate(message+' Tente novamente ou continue pela página.');
    schedule();
  }
  function stopExploring(focus=false){
    if(!state.exploring)return;
    state.exploring=false;
    if(!focus)frame.blur();
    schedule();
    if(focus)requestAnimationFrame(()=>{
      const target=!walk.hidden?walk:!retryPlayer.hidden?retryPlayer:next;
      target.focus({preventScroll:true});
    });
  }
  const canStartWalk=()=>state.visual&&state.ready&&!state.cinematic&&!state.playerError&&state.entryProgress===1&&state.progress===1&&state.active&&!state.exploring;
  function sync(){
    raf=0;
    if(!zone&&!state.active&&!state.exploring)return;
    const top=house.getBoundingClientRect().top;
    const travel=Math.max(1,house.offsetHeight-stage.offsetHeight), fraction=clamp(-top/travel);
    const active=top<stage.offsetHeight*.60&&top+house.offsetHeight>stage.offsetHeight*.45&&!document.hidden;
    if(state.exploring&&(!active||fraction<.68&&!reduced.matches))stopExploring();
    state.active=active;
    if(state.visual&&top<=5&&active&&!entered){
      entered=true;
      // On a slow connection, resume the same entrance rather than jumping
      // to the interior. A late arrival still has an explicit replay below.
      entryAnchor=Math.min(fraction,.999);
    }
    const local=entryAnchor===null?0:clamp((fraction-entryAnchor)/(1-entryAnchor));
    state.entryProgress=reduced.matches&&state.visual?1:state.exploring?1:clamp(local/.15);
    state.progress=reduced.matches&&state.visual?1:state.exploring?1:clamp((local-.15)/.73);
    if(state.visual)renderEntry(state.entryProgress);
    const key=[state.active,state.progress.toFixed(5),state.exploring].join(':');
    if(state.visual&&last!==key){
      frame.contentWindow?.postMessage({type:'MS_CASA_HERO_STATE',active:state.active,progress:state.progress,explore:state.exploring},origin);
      last=key;
    }
    const canWalk=canStartWalk();
    walk.hidden=!canWalk;
    retryPlayer.hidden=!(state.visual&&state.playerError&&active&&!state.cinematic);
    if(state.visual&&state.ready&&!state.cinematic){
      setStatus(canWalk?'Percurso concluído. Clique em Andar no ambiente para explorar.':'Role para acompanhar a entrada e percorrer a Casa.');
    }
    stop.hidden=!state.exploring;
    instructions.hidden=!state.exploring;
    replay.hidden=!state.visual||state.exploring||fraction<.36;
    gate.hidden=!state.loaded||state.visual;
    stage.classList.toggle('is-loading',!gate.hidden);
    stage.classList.toggle('is-exploring',state.exploring);
    stage.style.setProperty('--casa-entry',String(state.entryProgress));
    frame.tabIndex=state.exploring?0:-1;
    frame.setAttribute('aria-hidden',String(!state.exploring));
  }
  function schedule(){if(!raf)raf=requestAnimationFrame(sync);}
  function prime(event){
    if(!state.loaded||state.error){boot();return;}
    try{const film=frame.contentWindow?.__houseCinematic;if(film?.prime){film.prime({fromGesture:event.isTrusted});return;}}catch{}
    frame.contentWindow?.postMessage({type:'MS_CASA_HERO_PRIME'},origin);
  }
  start.addEventListener('click',prime);
  replay.addEventListener('click',()=>{
    entryAnchor=0;entered=true;
    house.scrollIntoView({behavior:'instant',block:'start'});schedule();
  });
  retryPlayer.addEventListener('click',()=>{
    if(!state.visual||!state.playerError||state.cinematic)return;
    state.playerError=false;retryPlayer.hidden=true;setStatus('Preparando personagem…');
    frame.contentWindow?.postMessage({type:'MS_CASA_HERO_RETRY_PLAYER'},origin);
  });
  walk.addEventListener('click',()=>{
    if(!canStartWalk())return;
    state.exploring=true;sync();frame.focus({preventScroll:true});
  });
  stop.addEventListener('click',()=>stopExploring(true));
  next.addEventListener('click',()=>stopExploring());
  addEventListener('keydown',e=>{if(e.key==='Escape'&&state.exploring)stopExploring(true);});
  addEventListener('message',e=>{
    if(e.origin!==origin||e.source!==frame.contentWindow||state.error)return;
    const data=e.data;
    switch(data?.type){
      case 'MS_CASA_HERO_CAPABILITIES': state.cinematic=data.cinematicOnly===true;break;
      case 'MS_CASA_HERO_MEDIA_BLOCKED':
        clearTimeout(frameTimer);
        state.blocked=data.gestureRequired===true;start.hidden=!state.blocked;
        start.textContent='Iniciar percurso';
        if(state.blocked)setGate('Toque para liberar o percurso de vídeo.');
        break;
      case 'MS_CASA_HERO_LOAD':{
        if(!state.blocked&&(!state.visual||data.phase==='player')){
          const label=typeof data.label==='string'&&data.label?data.label:'Preparando percurso…';
          const p=Math.round(clamp((Number(data.progress)||0)/100)*100);
          if(data.phase==='player')setStatus(label+' '+p+'%');
          else setGate(label+' '+p+'%',p);
        }
        break;
      }
      case 'MS_CASA_HERO_VISUAL_READY':
        clearTimeout(frameTimer);
        Object.assign(state,{visual:true,blocked:false,error:false});last='';start.hidden=true;
        renderEntry(0);frame.style.opacity='1';
        setStatus(state.cinematic?'Percurso cinematográfico · role para acompanhar':'Role para acompanhar a entrada e percorrer a Casa.');
        schedule();break;
      case 'MS_CASA_HERO_READY':
        state.ready=true;state.playerError=false;
        if(state.cinematic)setStatus('Percurso cinematográfico · role para acompanhar');
        break;
      case 'MS_CASA_HERO_PLAYER_ERROR':
        state.ready=false;state.playerError=true;stopExploring();setStatus('O passeio continua disponível. Você pode tentar os controles novamente.');break;
      case 'MS_CASA_HERO_ERROR':
        fail('Não foi possível concluir o carregamento do ambiente.');break;
      case 'MS_CASA_HERO_EXIT':stopExploring(true);break;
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
      if(zone&&!state.loaded&&!reduced.matches&&!navigator.connection?.saveData)boot();
      schedule();
    },{rootMargin:'1000px 0px'});
    io.observe(house);
  }else{zone=true;}
  addEventListener('scroll',schedule,{passive:true});
  addEventListener('resize',schedule,{passive:true});
  document.addEventListener('visibilitychange',schedule);
  start.hidden=false;
  window.MSCasaProcesso={metrics:()=>({...state})};
}
