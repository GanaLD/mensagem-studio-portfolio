// Services edition of the Projects audiovisual showcase. Dermacast opens first here.
const MAGO_YT='G_2jdXfXxiI';
const DERMACAST_YT='XVL_ToV0-uY';
const MOTORS_VANS_INSTITUTIONAL='https://video.wixstatic.com/video/ef8a3a_cb8012857e1149e08ee02383f47e2fa3/file';
const MOTORS_VANS_INSTITUTIONAL_POSTER='https://static.wixstatic.com/media/ef8a3a_cb8012857e1149e08ee02383f47e2fa3f000.jpg/v1/fill/w_1900,h_1080,al_c/ef8a3a_cb8012857e1149e08ee02383f47e2fa3f000.jpg';
function ytSrc(id,autoplay=false){return `https://www.youtube.com/embed/${id}?rel=0&modestbranding=1&enablejsapi=1&playsinline=1&mute=1${autoplay?'&autoplay=1':''}`}
function upgradeMotion(){
  const section=document.querySelector('#processo-criativo'),frame=document.querySelector('#ytFrame'),tabs=document.querySelector('#ytTabs');if(!section||!frame)return;
  const h2=section.querySelector('.section-head h2');if(h2)h2.textContent='ASSISTA AO PROCESSO CRIATIVO';
  const p=section.querySelector('.section-head p');if(p)p.textContent='Acompanhe o processo criativo em edição, composição e direção visual — da construção da imagem ao resultado final.';

  const target=frame.closest('.stage-main');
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

  const command=func=>{try{frame.contentWindow?.postMessage(JSON.stringify({event:'command',func,args:[]}), 'https://www.youtube.com')}catch{}};
  const setActive=button=>{
    if(!tabs)return;
    tabs.querySelectorAll('button').forEach(b=>{b.classList.toggle('active',b===button);b.setAttribute('aria-pressed',String(b===button));});
  };
  const showYoutube=(id,button)=>{
    if(institutional){institutional.pause();institutional.style.display='none'}
    frame.style.display='block';
    frame.src=ytSrc(id,false);
    frame.title=(id===DERMACAST_YT?'Dermacast':'Processo criativo')+' — Mensagem Studio';
    setActive(button);
  };
  const showInstitutional=button=>{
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

    setActive(dermacast);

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

  // DERMACAST é a primeira mídia exibida na página de Serviços.
  // A mídia só é hidratada quando a seção se aproxima da viewport.
  if(institutional){institutional.pause();institutional.style.display='none'}
  frame.style.display='block';
  if(!frame.dataset.src)frame.dataset.src=ytSrc(DERMACAST_YT,false);

  if(target&&!matchMedia('(hover:none)').matches&&target.dataset.msMotionHoverBound!=='1'){
    target.dataset.msMotionHoverBound='1';
    target.addEventListener('mouseenter',()=>{
      if(institutional&&institutional.style.display!=='none'){institutional.play().catch(()=>{});return}
      command('mute');command('playVideo');
    });
    target.addEventListener('mouseleave',()=>{
      if(institutional&&institutional.style.display!=='none'){institutional.pause();return}
      command('pauseVideo');
    });
  }
}

// Hydrate only when the showcase approaches the viewport.
upgradeMotion();
const frame=document.querySelector('#processo-criativo #ytFrame');
if(frame){
  const hydrate=()=>{if(!frame.getAttribute('src'))frame.src=frame.dataset.src;};
  if('IntersectionObserver' in window){
    const io=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){hydrate();io.disconnect();}},{rootMargin:'600px 0px'});
    io.observe(frame);
  }else{hydrate();}
}
