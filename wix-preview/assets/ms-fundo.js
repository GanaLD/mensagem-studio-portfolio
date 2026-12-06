// Preview: monta o fundo da marca e o spotlight dos cards.
// <script defer src="ms-fundo.js" data-fundo-host="main" data-fundo-mode="sticky|fixed" data-fundo-bleed data-spot=".card">
// data-fundo-bleed: a camada ocupa 100vw mesmo dentro de um host com largura máxima (z-index -1 no contexto isolado do host).
(()=>{
const me=document.currentScript||document.querySelector('script[src*="ms-fundo.js"]');
const cfg=me?.dataset||{};
const motion=matchMedia('(prefers-reduced-motion: reduce)');

function mountFundo(){
  const fixed=cfg.fundoMode==='fixed';
  const host=fixed?document.body:document.querySelector(cfg.fundoHost||'main');
  if(!host||host.querySelector(':scope>.ms-fundo'))return null;
  const el=document.createElement('div');
  el.className='ms-fundo'+(fixed?' ms-fundo--fixed':'')+(!fixed&&cfg.fundoBleed!=null?' ms-fundo--bleed':'');
  el.setAttribute('aria-hidden','true');
  el.innerHTML='<div class="ms-fundo__stage"><span class="ms-fundo__blob ms-fundo__blob--a"></span><span class="ms-fundo__blob ms-fundo__blob--b"></span><span class="ms-fundo__blob ms-fundo__blob--c"></span><span class="ms-fundo__grid"></span><span class="ms-fundo__grain"></span><span class="ms-fundo__vignette"></span></div>';
  const anchor=cfg.fundoAfter?host.querySelector(cfg.fundoAfter):null;
  if(anchor)anchor.after(el);else host.prepend(el);
  let raf=0,last=-1;
  const render=()=>{
    raf=0;
    const max=Math.max(1,document.documentElement.scrollHeight-innerHeight);
    const p=motion.matches?0:Math.round(Math.min(1,Math.max(0,scrollY/max))*1000)/1000;
    if(p!==last){el.style.setProperty('--ms-fundo-scroll',String(p));last=p;}
  };
  const schedule=()=>{if(!raf)raf=requestAnimationFrame(render);};
  addEventListener('scroll',schedule,{passive:true});
  addEventListener('resize',schedule,{passive:true});
  motion.addEventListener('change',schedule);
  render();
  return el;
}

function mountSpot(selector){
  if(!selector||!matchMedia('(hover:hover) and (pointer:fine)').matches)return;
  let current=null;
  const light=card=>{
    if(current&&current!==card)current.classList.remove('is-lit');
    current=card;
    if(!card)return;
    if(!card.classList.contains('ms-spot')){
      if(getComputedStyle(card).position==='static')card.style.position='relative';
      card.classList.add('ms-spot');
    }
    if(!card.querySelector(':scope>.ms-spot__glow')){
      const g=document.createElement('span');g.className='ms-spot__glow';g.setAttribute('aria-hidden','true');card.append(g);
    }
    card.classList.add('is-lit');
  };
  document.addEventListener('pointermove',e=>{
    const card=e.target.closest?.(selector)||null;
    if(card!==current)light(card);
    if(!card)return;
    const r=card.getBoundingClientRect();
    card.style.setProperty('--ms-spot-x',(e.clientX-r.left)+'px');
    card.style.setProperty('--ms-spot-y',(e.clientY-r.top)+'px');
  },{passive:true});
  document.addEventListener('pointerleave',()=>light(null));
}

mountFundo();
mountSpot(cfg.spot);
})();
