const block=document.querySelector('#processo-criativo');
if(block){
 const video=block.querySelector('video'), frame=block.querySelector('iframe');
 const full=block.querySelector('[data-processo-full]');
 let visible=false, expanded=false;
 function sync(){
   if(!visible||expanded||document.hidden){video.pause();return;}
   if(!video.getAttribute('src'))video.src=video.dataset.src;
   if(!matchMedia('(prefers-reduced-motion: reduce)').matches)video.play().catch(()=>{});
 }
 if('IntersectionObserver' in window){
   const io=new IntersectionObserver(entries=>{visible=entries.some(e=>e.isIntersecting);sync();},{rootMargin:'120px 0px',threshold:.05});
   io.observe(video);
 }else{visible=true;sync();}
 document.addEventListener('visibilitychange',sync);
 full.addEventListener('click',()=>{
   expanded=!expanded;
   full.setAttribute('aria-expanded',String(expanded));
   full.textContent=expanded?'Voltar à prévia':'Assistir ao processo completo';
   frame.hidden=!expanded;
   video.hidden=expanded;
   if(expanded)frame.src=frame.dataset.src;
   else frame.removeAttribute('src');
   sync();
 });
}
