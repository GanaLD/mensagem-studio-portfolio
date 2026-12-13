// The entrance uses stable layout offsets, not transformed rectangles, and leaves the 3D control code unchanged.
const selector=[
 '#services .services-grid>.service','#services #msServices3dShell','#services #msServicesMobileFallback',
 '#pdf .stage','#three .three-project-stage','#projects .projects-grid>.project',
 '#projects .ms-holo-projects','#brief .brief-card'
].join(',');
const mq=matchMedia('(prefers-reduced-motion: reduce)'), small=matchMedia('(max-width:760px)');
let raf=0,pool=[],running=!mq.matches,dirty=true;
const clamp=n=>Math.max(0,Math.min(1,n));
const absoluteTop=el=>{let y=0;for(let node=el;node;node=node.offsetParent)y+=node.offsetTop;return y;};
function refresh(){
 pool=Array.from(document.querySelectorAll(selector),el=>({el,y:null,s:null}));
 dirty=false;
}
function draw(){
 raf=0;
 if(dirty)refresh();
 const h=document.documentElement.clientHeight||innerHeight,viewportY=scrollY,compact=small.matches;
 const changes=[];
 for(const it of pool){
  if(!running){it.el.removeAttribute('data-ms-home-rise');continue;}
  if(!it.el.offsetWidth)continue;
  const y=absoluteTop(it.el)-viewportY;
  if(y>h*2||y+it.el.offsetHeight<-h*.4)continue;
  const x=clamp((h*1.03-y)/(h*.46)),f=1-x*x*(3-2*x);
  const scale=Math.round((1+f*(compact?.048:.085))*1000)/1000;
  const shift=Math.round(f*Math.min(compact?66:118,h*(compact?.105:.17))*10)/10;
  if(it.s!==scale||it.y!==shift)changes.push([it,shift,scale]);
 }
 for(const [it,y,s] of changes){
  it.el.setAttribute('data-ms-home-rise','');
  it.el.style.setProperty('--ms-home-rise-y',y+'px');
  it.el.style.setProperty('--ms-home-rise-scale',String(s));it.y=y;it.s=s;
 }
}
const schedule=()=>{if(!raf&&!document.hidden)raf=requestAnimationFrame(draw);};
const layout=()=>{dirty=true;schedule();};
addEventListener('scroll',schedule,{passive:true});
addEventListener('resize',schedule,{passive:true});
addEventListener('pageshow',layout);
document.addEventListener('visibilitychange',schedule);
mq.addEventListener('change',()=>{running=!mq.matches;layout();});
small.addEventListener('change',layout);
if('MutationObserver' in window){
 const observer=new MutationObserver(layout);
 for(const id of ['services','projects']){const node=document.getElementById(id)?.querySelector('.wrap');if(node)observer.observe(node,{childList:true});}
}
layout();
