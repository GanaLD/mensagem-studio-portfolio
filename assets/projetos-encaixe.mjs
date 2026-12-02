const grid=document.getElementById('grid');
if(grid&&'translate' in grid.style){
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const compact=matchMedia('(max-width:650px)');
  let raf=0,dirty=true,items=[],visible=true,running=false;
  const clamp=n=>Math.min(1,Math.max(0,n));
  const smooth=n=>n*n*(3-2*n);
  const measure=()=>{
    // offsetTop comes from the actual grid layout; transformed cards never move their own scroll trigger.
    items=Array.from(grid.children).filter(el=>el.matches('.card')&&el.getClientRects().length)
      .map(el=>({el,top:el.offsetTop,y:NaN,scale:NaN}));
    dirty=false;
  };
  function render(){
    raf=0;
    if(!running||!visible||document.hidden)return;
    if(dirty)measure();
    const vh=document.documentElement.clientHeight||innerHeight,top=grid.getBoundingClientRect().top;
    const small=compact.matches,rows=new Map();
    for(const item of items){
      const i=rows.get(item.top)||0;rows.set(item.top,i+1);
      const lag=small?0:Math.min(i,2)*vh*.055;
      const viewportY=top+item.top+lag;
      const p=smooth(clamp((vh*1.04-viewportY)/(vh*.51)));
      const remain=1-p;
      const y=Math.round(remain*Math.min(small?72:142,vh*(small?.12:.19))*10)/10;
      const scale=Math.round((1+remain*(small?.055:.115))*1000)/1000;
      if(item.y!==y){item.el.style.setProperty('--ms-card-y',y+'px');item.y=y;}
      if(item.scale!==scale){item.el.style.setProperty('--ms-card-scale',String(scale));item.scale=scale;}
    }
  }
  const schedule=()=>{if(!raf&&running&&visible&&!document.hidden)raf=requestAnimationFrame(render);};
  const layout=()=>{dirty=true;schedule();};
  const lock=()=>{
    running=!motion.matches;
    if(running){
      dirty=true;grid.setAttribute('data-ms-card-flow','');schedule();
    }else{
      if(raf)cancelAnimationFrame(raf);raf=0;
      grid.removeAttribute('data-ms-card-flow');
    }
  };
  addEventListener('scroll',schedule,{passive:true});
  addEventListener('resize',layout,{passive:true});
  addEventListener('pageshow',layout);
  document.addEventListener('projectfilterchange',layout);
  document.addEventListener('visibilitychange',schedule);
  motion.addEventListener('change',lock);
  compact.addEventListener('change',layout);
  if('ResizeObserver' in window){
    const ro=new ResizeObserver(layout);ro.observe(grid);
  }
  if('IntersectionObserver' in window){
    const io=new IntersectionObserver(([entry])=>{visible=entry?.isIntersecting===true;if(visible)layout();},{rootMargin:'35% 0px'});
    io.observe(grid);
  }
  lock();
}
