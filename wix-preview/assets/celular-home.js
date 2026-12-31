// No celular, o som sai ao descer, para não cobrir o conteúdo, e volta ao subir. O WhatsApp fica sempre.
(() => {
  const small=matchMedia('(max-width:760px)');
  const root=document.documentElement;
  let last=scrollY;
  const show=()=>root.classList.remove('ms-descendo');
  addEventListener('scroll',()=>{
    if(!small.matches){show();return;}
    const delta=scrollY-last;
    if(Math.abs(delta)<6)return;
    last=scrollY;
    const busy=document.querySelector('.ms-sound-more[aria-expanded="true"]')
      ||document.querySelector('.ms-sound-dock:focus-within');
    const atEnd=scrollY+innerHeight>root.scrollHeight-160;
    root.classList.toggle('ms-descendo',delta>0&&scrollY>120&&!busy&&!atEnd);
  },{passive:true});
  small.addEventListener('change',show);
})();
