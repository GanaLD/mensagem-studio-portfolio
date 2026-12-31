// Preview host: same House, same HeroScroll entrance and guided camera, in its own section.
const house=document.querySelector('[data-casa-processo]');
if(house){
  const stage=house.querySelector('.ms-processo-casa-stage'), frame=stage.querySelector('iframe');
  const copy=stage.querySelector('.ms-processo-casa-copy');
  const status=copy.querySelector('[data-casa-status]'), start=copy.querySelector('[data-casa-start]');
  const walk=copy.querySelector('[data-casa-walk]'), stop=copy.querySelector('[data-casa-stop]');
  const handoff=document.createElement('div');
  handoff.className='ms-casa-handoff';handoff.hidden=true;
  const handoffLabel=document.createElement('span');
  handoffLabel.className='ms-casa-handoff-label';handoffLabel.textContent='Exploração livre · 3D';
  const handoffNotice=document.createElement('p');
  handoffNotice.className='ms-casa-handoff-notice';handoffNotice.setAttribute('role','status');handoffNotice.hidden=true;
  const retryPlayer=document.createElement('button');
  retryPlayer.type='button';retryPlayer.hidden=true;
  retryPlayer.dataset.casaRetryPlayer='';
  retryPlayer.textContent='Tentar novamente';
  walk.textContent='Entrar na casa';
  handoff.append(handoffLabel,walk,handoffNotice,retryPlayer);
  stage.insertBefore(handoff,copy);
  const next=copy.querySelector('[data-casa-next]'), replay=copy.querySelector('[data-casa-replay]');
  const gate=stage.querySelector('[data-casa-gate]'), gateText=gate.querySelector('[data-casa-gate-detail]');
  const meter=gate.querySelector('progress'), instructions=copy.querySelector('[data-casa-instructions]');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)'), origin=location.origin;
  const connection = navigator.connection;
  const onDemand = connection?.saveData || ['slow-2g','2g','3g'].includes(connection?.effectiveType);
  const clamp=x=>Math.max(0,Math.min(1,x));
  const state={loaded:false,visual:false,ready:false,cinematic:false,exploring:false,active:false,progress:0,entryProgress:0,blocked:false,error:false,playerError:false,loadProgress:0,entryEngine:'css'};
  let raf=0,last='',zone=false,entry=null,entryAnchor=null,trackStartUnits=0,entered=false,frameTimer=0;
  // Keep the entrance at frame zero until the viewer paints and the gesture ends.
  let holding=false, bypass=false, touching=false, releaseTimer=0;
  let previousTop=house.getBoundingClientRect().top;
  function releaseHold(){
    holding=false;
    clearTimeout(releaseTimer);
  }
  function settleInput(){
    clearTimeout(releaseTimer);
    if(holding && state.visual && !touching){
      releaseTimer=setTimeout(releaseHold,180);
    }
  }
  function guardEntry(){
    const top=house.getBoundingClientRect().top;
    const crossed=previousTop>0 && top<=0;
    if(top>2 && previousTop<=2)bypass=false;
    previousTop=top;
    if(top>2){
      releaseHold();
      return;
    }
    if(bypass || reduced.matches || state.error)return;
    if(!state.visual && (crossed || (top<=0 && top>stage.offsetHeight-house.offsetHeight))){
      if(!state.loaded && !onDemand)boot();
      holding=state.loaded;
    }
    if(holding && top < -.5){
      window.scrollTo({top:scrollY+top,behavior:'instant'});
      settleInput();
    }
  }
  function blockForward(event){
    if(!holding || event.ctrlKey)return;
    if(event.cancelable)event.preventDefault();
    settleInput();
  }
  addEventListener('wheel',event=>{
    if(event.deltaY>0)blockForward(event);
  },{passive:false,capture:true});
  let touchY=0;
  addEventListener('touchstart',event=>{
    touching=event.touches.length===1;
    if(touching)touchY=event.touches[0].clientY;
  },{passive:true});
  addEventListener('touchmove',event=>{
    if(!touching || event.touches.length!==1)return;
    const y=event.touches[0].clientY;
    if(y<touchY)blockForward(event);
    touchY=y;
  },{passive:false,capture:true});
  function endTouch(){
    touching=false;
    settleInput();
  }
  addEventListener('touchend',endTouch,{passive:true});
  addEventListener('touchcancel',endTouch,{passive:true});
  addEventListener('keydown',event=>{
    if(event.target.closest?.('button,input,textarea,select,[contenteditable]'))return;
    if(['ArrowDown','PageDown','End'].includes(event.key) || (event.key===' '&&!event.shiftKey))blockForward(event);
  });
  document.addEventListener('click',event=>{
    const link=event.target.closest('a[href*="#"]');
    if(!link || link.pathname!==location.pathname)return;
    const target=document.getElementById(link.hash.slice(1));
    if(target && target.getBoundingClientRect().top>=house.getBoundingClientRect().bottom-1){
      bypass=true;
      releaseHold();
    }
  },true);
  function watchLoading(){
    clearTimeout(frameTimer);
    frameTimer=setTimeout(()=>{
      if(!state.visual && !state.blocked && !state.error)fail('O carregamento da Casa parou.');
    },45000);
  }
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
    if(state.error)bypass=false;
    Object.assign(state,{loaded:true,error:false,visual:false,ready:false,blocked:false,playerError:false,cinematic:false,loadProgress:0});
    watchLoading();
    entered=false;entryAnchor=null;trackStartUnits=0;last='';start.hidden=true;frame.style.opacity='0';
    house.style.removeProperty('--casa-runway-min');
    setGate('Conectando ao visualizador 3D…',0);
    frame.src=frame.dataset.src;
    schedule();
  }
  function fail(message){
    releaseHold();
    clearTimeout(frameTimer);
    Object.assign(state,{error:true,visual:false,ready:false,playerError:false,blocked:false});
    stopExploring();frame.removeAttribute('src');frame.style.opacity='0';
    house.style.removeProperty('--casa-runway-min');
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
    if(!zone&&!state.active&&!state.exploring&&!holding)return;
    guardEntry();
    const top=house.getBoundingClientRect().top, height=Math.max(1,stage.offsetHeight);
    const travel=Math.max(1,house.offsetHeight-height), fraction=clamp(-top/travel);
    const active=top<height*.60&&top+house.offsetHeight>height*.45&&!document.hidden;
    state.active=active;
    if(state.visual&&top<=5&&active&&!entered){
      entered=true;
      // Begin from the first frame, even when the visual viewer was slow to arrive.
      entryAnchor=Math.min(fraction,.999);
      trackStartUnits=Math.max(0,-top)/height;
    }
    // The film can open deep in the section (refresh, anchor), and only later say it is a film:
    // it then follows the page position instead of waiting for the few pixels that are left.
    if(state.cinematic&&entryAnchor>.05)entryAnchor=0;
    const desktopTrack=state.visual&&!state.cinematic&&!reduced.matches&&entered;
    const trackUnits=Math.max(1.45,3-trackStartUnits);
    // Reserve a full viewport for the handoff without making the normal route longer.
    // If the scene started late, grow only enough to fit the animation and the same handoff.
    const runway=desktopTrack&&trackStartUnits+trackUnits>3?`${Math.ceil(height*(2+trackStartUnits+trackUnits))}px`:'';
    if(house.style.getPropertyValue('--casa-runway-min')!==runway)house.style.setProperty('--casa-runway-min',runway);
    const local=entryAnchor===null?0:desktopTrack?clamp((-top/height-trackStartUnits)/trackUnits):clamp((fraction-entryAnchor)/(1-entryAnchor));
    if(state.exploring&&(!active||desktopTrack&&local<.9))stopExploring();
    state.entryProgress=reduced.matches&&state.visual?1:state.exploring?1:clamp(local/.15);
    state.progress=reduced.matches&&state.visual?1:state.exploring?1:desktopTrack?clamp((local-.15)/.85):clamp((local-.15)/.73);
    if(state.visual)renderEntry(state.entryProgress);
    const key=[state.active,state.progress.toFixed(5),state.exploring].join(':');
    if(state.visual&&last!==key){
      frame.contentWindow?.postMessage({type:'MS_CASA_HERO_STATE',active:state.active,progress:state.progress,explore:state.exploring},origin);
      last=key;
    }
    const completed=state.visual&&active&&state.entryProgress===1&&state.progress===1&&!state.exploring;
    const showHandoff=completed&&!state.cinematic;
    const canWalk=canStartWalk();
    const showRetry=showHandoff&&state.playerError;
    const noticeText=showRetry?'Não foi possível preparar os controles 3D.':'Preparando os controles 3D…';
    if(showHandoff&&!canWalk&&handoffNotice.textContent!==noticeText)handoffNotice.textContent=noticeText;
    handoff.hidden=!showHandoff;
    handoff.classList.toggle('is-pending',showHandoff&&!canWalk&&!showRetry);
    handoffNotice.hidden=!showHandoff||canWalk;
    if(canWalk&&document.activeElement===retryPlayer)requestAnimationFrame(()=>{if(!walk.hidden)walk.focus({preventScroll:true});});
    walk.hidden=!canWalk;
    retryPlayer.hidden=!showRetry;
    if(state.visual&&state.cinematic){
      setStatus(completed?'Percurso concluído. Neste dispositivo, a Casa funciona no modo vídeo.':'Percurso cinematográfico · role para acompanhar.');
    }else if(completed){
      setStatus('Percurso guiado concluído.');
    }else if(state.visual&&state.ready){
      setStatus('Role para acompanhar a entrada e percorrer a Casa.');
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
    if(state.blocked){state.blocked=false;watchLoading();}
    try{const film=frame.contentWindow?.__houseCinematic;if(film?.prime){film.prime({fromGesture:event.isTrusted});return;}}catch{}
    frame.contentWindow?.postMessage({type:'MS_CASA_HERO_PRIME'},origin);
  }
  start.addEventListener('click',prime);
  replay.addEventListener('click',()=>{
    entryAnchor=0;trackStartUnits=0;entered=true;
    house.scrollIntoView({behavior:'instant',block:'start'});schedule();
  });
  retryPlayer.addEventListener('click',()=>{
    if(!state.visual||!state.playerError||state.cinematic)return;
    state.playerError=false;setStatus('Preparando personagem…');
    frame.contentWindow?.postMessage({type:'MS_CASA_HERO_RETRY_PLAYER'},origin);schedule();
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
          if(!state.visual && p>state.loadProgress)watchLoading();
          if(data.phase==='player')setStatus(label+' '+p+'%');
          else setGate(label+' '+p+'%',p);
        }
        break;
      }
      case 'MS_CASA_HERO_VISUAL_READY':
        clearTimeout(frameTimer);
        guardEntry();
        Object.assign(state,{visual:true,blocked:false,error:false});last='';start.hidden=true;
        renderEntry(0);frame.style.opacity='1';
        settleInput();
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
      if(zone&&!state.loaded&&!reduced.matches&&!onDemand)boot();
      schedule();
    },{rootMargin:'1000px 0px'});
    io.observe(house);
  }else{zone=true;}
  addEventListener('scroll',()=>{guardEntry();schedule();},{passive:true});
  addEventListener('resize',schedule,{passive:true});
  document.addEventListener('visibilitychange',schedule);
  reduced.addEventListener?.('change',()=>{releaseHold();schedule();});
  start.hidden=false;
  if (onDemand || reduced.matches) {
    setStatus('Carregue a visita virtual ou continue pela página.');
    start.textContent='Carregar visita';
    house.style.minHeight='100svh';
    start.addEventListener('click',()=>house.style.removeProperty('min-height'),{once:true});
  }
  window.MSCasaProcesso={metrics:()=>({...state,holding})};
}
