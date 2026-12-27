// Preview: "cena grande → bloco". Progresso ligado ao scroll (mesmo princípio do scrub do
// GSAP ScrollTrigger, sem carregar a biblioteca): 0 quando o topo da cena entra pela base da
// tela, 1 quando a cena chega perto do topo. Reverso ao rolar para cima.
const shell=document.getElementById('iphone3d');
if(shell){
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const clamp=n=>Math.min(1,Math.max(0,n));
  const ease=n=>1-Math.pow(1-n,3);
  let raf=0,last=-1,visible=true;
  shell.classList.add('ms-cena');
  const render=()=>{
    raf=0;
    if(motion.matches){if(last!==1){shell.style.setProperty('--ms-cena-p','1');last=1;}return;}
    const vh=document.documentElement.clientHeight||innerHeight;
    const r=shell.getBoundingClientRect();
    // começa quando o topo está a 95% da tela (ou onde a cena já está ao abrir a página,
    // se ela aparecer logo de cara) e termina quando o topo chega a 14% da tela
    const docTop=r.top+scrollY;
    const start=Math.min(vh*.95,docTop),end=vh*.14;
    const p=Math.round(ease(clamp((start-r.top)/Math.max(1,start-end)))*1000)/1000;
    if(p!==last){shell.style.setProperty('--ms-cena-p',String(p));last=p;}
  };
  const schedule=()=>{if(!raf&&visible)raf=requestAnimationFrame(render);};
  addEventListener('scroll',schedule,{passive:true});
  addEventListener('resize',schedule,{passive:true});
  addEventListener('pageshow',schedule);
  motion.addEventListener('change',schedule);
  if('IntersectionObserver' in window){
    new IntersectionObserver(([e])=>{visible=!!e?.isIntersecting;if(visible)schedule();},{rootMargin:'20% 0px'}).observe(shell);
  }
  render();
}
