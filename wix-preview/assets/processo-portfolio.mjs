const MAGO_YT='G_2jdXfXxiI';
// Same full 3:31 studio-owned video already delivered natively in the published Photoshop case.
const MAGO_MP4='https://video.wixstatic.com/video/ef8a3a_1fb5082116104ec08b7e3a25b0f17011/720p/mp4/file.mp4';
const MAGO_POSTER='https://static.wixstatic.com/media/ef8a3a_1fb5082116104ec08b7e3a25b0f17011f000.jpg/v1/fill/w_1280,h_720,al_c/ef8a3a_1fb5082116104ec08b7e3a25b0f17011f000.jpg';
const DERMACAST_YT='XVL_ToV0-uY';
const MOTORS_VANS_INSTITUTIONAL='https://video.wixstatic.com/video/ef8a3a_cb8012857e1149e08ee02383f47e2fa3/file';
const MOTORS_VANS_INSTITUTIONAL_POSTER='https://static.wixstatic.com/media/ef8a3a_cb8012857e1149e08ee02383f47e2fa3f000.jpg/v1/fill/w_1900,h_1080,al_c/ef8a3a_cb8012857e1149e08ee02383f47e2fa3f000.jpg';
function ytSrc(id,autoplay=false){return `https://www.youtube.com/embed/${id}?rel=0&modestbranding=1&enablejsapi=1&playsinline=1&mute=1&origin=${encodeURIComponent(location.origin)}${autoplay?'&autoplay=1':''}`}
function upgradeMotion(){
  const section=document.querySelector('#processo-criativo'),frame=document.querySelector('#ytFrame'),tabs=document.querySelector('#ytTabs');if(!section||!frame)return;
  frame.referrerPolicy='strict-origin-when-cross-origin';
  const h2=section.querySelector('.section-head h2');if(h2)h2.textContent='ASSISTA AO PROCESSO CRIATIVO';
  const p=section.querySelector('.section-head p');if(p)p.textContent='Acompanhe o processo criativo em edição, composição e direção visual — da construção da imagem ao resultado final.';

  const target=frame.closest('.stage-main');
  let selectedYoutube=MAGO_YT;
  let autoAttempted=false;
  let wantsPlayback=false;
  let nativeFailed=false;
  let youtubeFallback=false;
  const magoVideo=target ? document.createElement('video') : null;
  if(magoVideo){
    magoVideo.id='creativeMagoVideo';
    magoVideo.controls=true;
    magoVideo.muted=true;
    magoVideo.defaultMuted=true;
    magoVideo.playsInline=true;
    magoVideo.preload='none';
    magoVideo.setAttribute('aria-label','Processo criativo: Mago na Floresta');
    Object.assign(magoVideo.style,{display:'block',width:'100%',height:'100%',minHeight:'0',objectFit:'contain',background:'#000'});
    frame.before(magoVideo);
  }
  let institutional=target?.querySelector('#motionInstitutionalVideo');
  if(target&&!institutional){
    institutional=document.createElement('video');
    institutional.id='motionInstitutionalVideo';
    institutional.dataset.src=MOTORS_VANS_INSTITUTIONAL;
    institutional.dataset.poster=MOTORS_VANS_INSTITUTIONAL_POSTER;
    institutional.controls=true;
    institutional.muted=true;
    institutional.playsInline=true;
    institutional.preload='none';
    institutional.setAttribute('aria-label','Institucional Motors Vans');
    target.insertBefore(institutional,frame.nextSibling);
  }

  const command=func=>{if(!frame.getAttribute('src'))return;try{frame.contentWindow?.postMessage(JSON.stringify({event:'command',func,args:[]}), 'https://www.youtube.com')}catch{}};
  const setActive=button=>{
    if(!tabs)return;
    tabs.querySelectorAll('button').forEach(b=>{b.classList.toggle('active',b===button);b.setAttribute('aria-pressed',String(b===button));});
  };
  const hideMago=()=>{
    if(magoVideo){magoVideo.pause();magoVideo.style.display='none'}
  };
  const showOriginalYoutube=(autoplay=false)=>{
    hideMago();
    youtubeFallback=true;
    frame.style.display='block';
    frame.loading='eager';
    frame.title='Processo criativo: Mago na Floresta — YouTube';
    frame.src=ytSrc(MAGO_YT,autoplay);
  };
  const showMago=(autoplay)=>{
    wantsPlayback=autoplay;
    if(!magoVideo||nativeFailed){showOriginalYoutube(autoplay);return;}
    youtubeFallback=false;
    command('pauseVideo');
    frame.style.display='none';
    magoVideo.style.display='block';
    if(!magoVideo.getAttribute('src')){
      magoVideo.poster=MAGO_POSTER;
      magoVideo.src=MAGO_MP4;
    }
    // Keep the browser's own play/unmute controls when autoplay is denied by a viewer's settings.
    if(autoplay)magoVideo.play().catch(error=>{
      if(error?.name==='NotSupportedError'&&selectedYoutube===MAGO_YT&&!nativeFailed){
        nativeFailed=true;
        const rect=target.getBoundingClientRect();
        showOriginalYoutube(wantsPlayback&&!document.hidden&&rect.top<innerHeight&&rect.bottom>0);
      }
    });
  };
  magoVideo?.addEventListener('error',()=>{
    nativeFailed=true;
    const rect=target.getBoundingClientRect();
    const visible=rect.top<innerHeight&&rect.bottom>0;
    if(selectedYoutube===MAGO_YT&&!youtubeFallback)showOriginalYoutube(wantsPlayback&&visible&&!document.hidden);
  });
  const showYoutube=(id,button)=>{
    selectedYoutube=id;
    if(institutional){institutional.pause();institutional.style.display='none'}
    if(id===MAGO_YT){
      autoAttempted=true;
      showMago(true);
    }else{
      hideMago();
      youtubeFallback=false;
      frame.style.display='block';
      frame.title='Dermacast — Mensagem Studio';
      frame.src=ytSrc(id,false);
    }
    setActive(button);
  };
  const showInstitutional=button=>{
    selectedYoutube=null;
    hideMago();
    youtubeFallback=false;
    command('pauseVideo');
    frame.style.display='none';
    if(institutional){
      if(!institutional.getAttribute('poster')&&institutional.dataset.poster)institutional.setAttribute('poster',institutional.dataset.poster);
      if(!institutional.getAttribute('src')&&institutional.dataset.src)institutional.setAttribute('src',institutional.dataset.src);
      institutional.style.display='block';
      try{institutional.currentTime=0}catch{}
      institutional.play().catch(()=>{});
    }
    setActive(button);
  };

  if(tabs){
    const dermacast=tabs.querySelector('button[data-yt="'+DERMACAST_YT+'"]');
    const mago=tabs.querySelector('button[data-yt="'+MAGO_YT+'"]');
    if(dermacast)dermacast.textContent='DERMACAST';
    if(mago)mago.textContent='Processo criativo';

    let institutionalButton=tabs.querySelector('button[data-video="motors-vans-institucional"]');
    if(!institutionalButton){
      institutionalButton=document.createElement('button');
      institutionalButton.type='button';
      institutionalButton.dataset.video='motors-vans-institucional';
      institutionalButton.textContent='INSTITUCIONAL';
      tabs.appendChild(institutionalButton);
    }

    setActive(mago);

    if(tabs.dataset.msMotionTabsBound!=='1'){
      tabs.dataset.msMotionTabsBound='1';
      tabs.addEventListener('click',e=>{
        const b=e.target.closest('button[data-yt],button[data-video]');
        if(!b)return;
        if(b.dataset.video==='motors-vans-institucional')showInstitutional(b);
        else if(b.dataset.yt)showYoutube(b.dataset.yt,b);
      });
    }
  }

  // Keep the media dormant at page entry, with the original Mago selected.
  if(institutional){institutional.pause();institutional.style.display='none'}
  frame.style.display='none';

  if(target&&!matchMedia('(hover:none)').matches&&target.dataset.msMotionHoverBound!=='1'){
    target.dataset.msMotionHoverBound='1';
    target.addEventListener('mouseenter',()=>{
      if(institutional&&institutional.style.display!=='none'){institutional.play().catch(()=>{});return}
      // Mago starts from viewport visibility, not hover; do not mute a viewer who enabled sound manually.
      if(selectedYoutube!==MAGO_YT){command('mute');command('playVideo');}
    });
    target.addEventListener('mouseleave',()=>{
      if(institutional&&institutional.style.display!=='none'){institutional.pause();return}
      if(selectedYoutube!==MAGO_YT)command('pauseVideo');
    });
  }

  // Native muted autoplay on first visible arrival; pausing on exit never changes the user's volume.
  const syncMago=()=>{
    if(!target||selectedYoutube!==MAGO_YT)return;
    const rect=target.getBoundingClientRect();
    const visiblePixels=Math.min(rect.bottom,innerHeight)-Math.max(rect.top,0);
    if(document.hidden||visiblePixels<=0){
      magoVideo?.pause();
      if(youtubeFallback)command('pauseVideo');
      return;
    }
    const visiblyArrived=visiblePixels>=Math.min(rect.height,innerHeight)*.25;
    if(!autoAttempted&&visiblyArrived){
      autoAttempted=true;
      const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
      showMago(!reduce);
    }
  };
  if(target&&'IntersectionObserver' in window){
    const io=new IntersectionObserver(syncMago,{threshold:[0,.10,.25]});
    io.observe(target);
  }else{
    addEventListener('scroll',syncMago,{passive:true});
    addEventListener('resize',syncMago,{passive:true});
    syncMago();
  }
  document.addEventListener('visibilitychange',syncMago);
}

upgradeMotion();
