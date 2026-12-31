const PDF_PROXY='https://ktkikndmcsezuivfcsft.supabase.co/functions/v1/ms-lab-pdf-assets?asset=';
const PDF_KEYS={
  '1j04wCMeiCb7JIvD2g2iHWrw06jynyCP9':'manual',
  '1aqI0tbJjItjRLoZcvCd1Asm24e-O1pYs':'mediakit',
  '1j3yee9MH266rojP_F8IwkHfKsLqTvihj':'branding',
  '1O70TxveLOia-045XtQzSBiBLJsVcUv91':'brandessential',
  '1g2Vb8HoxaY2l4wv-TeZDi9laZhi3BPXP':'manualbasic'
};

const style=document.createElement('style');
style.id='pdfClickViewerStyle';
style.textContent=`
#pdf .stage-main{overflow:hidden;background:rgba(8,9,7,.52)}
#pdfFrame{display:none!important;pointer-events:none!important;width:100%;height:70vh;min-height:70vh;border:0;background:#fff}\n#pdf .stage-main.pdf-drive-mode #pdfFrame{display:block!important;pointer-events:auto!important}\n#pdf .stage-main.pdf-drive-mode .pdf-click-viewer{display:none!important}
.pdf-click-viewer{position:relative;width:100%;height:70vh;min-height:70vh;display:grid;place-items:center;overflow:hidden;isolation:isolate;background:radial-gradient(circle at 50% 45%,rgba(255,255,255,.035),rgba(0,0,0,.12) 48%,rgba(0,0,0,.32));touch-action:pan-y}
.pdf-click-viewer canvas{display:block;max-width:calc(100% - 34px);max-height:calc(100% - 34px);box-shadow:0 22px 64px rgba(0,0,0,.38);background:#fff;pointer-events:none}
.pdf-click-zone{position:absolute;z-index:5;top:0;bottom:0;width:42%;border:0;background:transparent;padding:0;cursor:pointer;touch-action:pan-y;-webkit-tap-highlight-color:transparent}
.pdf-click-zone.prev{left:0}.pdf-click-zone.next{right:0}
.pdf-click-zone:before{content:'';position:absolute;top:0;bottom:0;width:46%;opacity:0;transition:opacity .18s ease;pointer-events:none}
.pdf-click-zone.prev:before{left:0;background:linear-gradient(90deg,rgba(0,0,0,.36),transparent)}
.pdf-click-zone.next:before{right:0;background:linear-gradient(-90deg,rgba(0,0,0,.36),transparent)}
.pdf-click-zone:hover:before,.pdf-click-zone:focus-visible:before{opacity:1}
.pdf-arrow{position:absolute;top:50%;transform:translateY(-50%);width:48px;height:48px;border:1px solid rgba(255,255,255,.24);background:rgba(5,6,5,.72);backdrop-filter:blur(10px);display:grid;place-items:center;font-size:24px;line-height:1;color:#f4f4f4;opacity:.74;transition:opacity .18s ease,transform .18s ease,border-color .18s ease}
.pdf-click-zone.prev .pdf-arrow{left:18px}.pdf-click-zone.next .pdf-arrow{right:18px}
.pdf-click-zone:hover .pdf-arrow,.pdf-click-zone:focus-visible .pdf-arrow{opacity:1;border-color:#ffda27}
.pdf-click-zone.prev:hover .pdf-arrow{transform:translate(-3px,-50%)}.pdf-click-zone.next:hover .pdf-arrow{transform:translate(3px,-50%)}
.pdf-click-zone[disabled]{cursor:default}.pdf-click-zone[disabled] .pdf-arrow{opacity:.18;border-color:rgba(255,255,255,.12)}
.pdf-page-indicator{position:absolute;z-index:7;left:50%;bottom:16px;transform:translateX(-50%);padding:9px 12px;border:1px solid rgba(255,255,255,.16);background:rgba(5,6,5,.78);backdrop-filter:blur(10px);font-size:10px;letter-spacing:.12em;text-transform:uppercase;color:#d8d8d8;pointer-events:none}
.pdf-load-state{position:absolute;z-index:3;inset:0;display:grid;place-items:center;text-align:center;padding:30px;font-size:11px;letter-spacing:.13em;text-transform:uppercase;color:#ffda27;pointer-events:none}
#pdf .stage-note{z-index:8}
.pdf-ampliar{display:none}
@media(max-width:760px){
  .pdf-click-viewer{height:auto;min-height:0;grid-template-columns:52px minmax(0,1fr) 52px;grid-template-rows:auto 60px}
  .pdf-click-viewer canvas{grid-area:1/1/2/4;max-width:100%;max-height:none;min-height:190px;box-shadow:none}
  .pdf-ampliar{display:block;grid-area:1/1/2/4;align-self:stretch;justify-self:stretch;z-index:4;border:0;background:none;padding:0;touch-action:pan-y;-webkit-tap-highlight-color:transparent}
  .pdf-ampliar:focus-visible{outline:2px solid #ffda27;outline-offset:-3px}
  .pdf-click-zone{position:static;width:52px;height:60px;display:grid;place-items:center}
  .pdf-click-zone.prev{grid-area:2/1}.pdf-click-zone.next{grid-area:2/3}
  .pdf-click-zone:before{display:none}
  .pdf-click-zone .pdf-arrow,.pdf-click-zone:hover .pdf-arrow{position:static;transform:none!important;width:44px;height:44px;border-radius:50%;font-size:20px;opacity:1}
  .pdf-click-zone[disabled] .pdf-arrow{opacity:.35}
  .pdf-page-indicator{position:static;grid-area:2/2;transform:none;border:0;background:none;backdrop-filter:none;font-size:14px;letter-spacing:0;text-transform:none;color:#fff}
  .pdf-load-state{inset:0 0 60px;font-size:13px;letter-spacing:0;text-transform:none}
}
.pdf-tela{width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:0;border:0;background:#050b18;color:#fff}
.pdf-tela[open]{display:grid;grid-template-rows:auto minmax(0,1fr)}
.pdf-tela-barra{display:flex;align-items:center;gap:8px;padding:max(10px,env(safe-area-inset-top)) 14px 10px}
.pdf-tela-barra span{flex:1;font:700 15px/1.2 'Work Sans',sans-serif}
.pdf-tela-barra button{min-width:44px;min-height:44px;padding:0 14px;border:1px solid #ffffff50;border-radius:32px;background:#132348;color:#fff;font:700 14px/1 'Work Sans',sans-serif}
.pdf-tela-barra button:disabled{opacity:.35}
.pdf-tela-barra button:focus-visible{outline:2px solid #ffda27;outline-offset:3px}
.pdf-tela-folha{overflow:auto;overscroll-behavior:contain;display:grid;align-items:center;justify-items:start}
.pdf-tela-folha canvas{display:block;background:#fff}
`;
document.head.append(style);

async function bootPdfClickViewer(){
  const stage=document.querySelector('#pdf .stage-main');
  const legacy=document.querySelector('#pdfFrame');
  const tabs=document.querySelector('#pdfTabs');
  if(!stage||!legacy||!tabs||stage.dataset.clickViewer==='1') return;
  stage.dataset.clickViewer='1';
  legacy.setAttribute('aria-hidden','true');
  legacy.tabIndex=-1;

  const viewer=document.createElement('div');
  viewer.className='pdf-click-viewer';
  viewer.setAttribute('aria-label','Visualizador de PDF por páginas');
  viewer.innerHTML=`<canvas id="pdfPageCanvas" aria-hidden="true"></canvas>
    <button class="pdf-click-zone prev" type="button" aria-label="Página anterior"><span class="pdf-arrow">←</span></button>
    <button class="pdf-click-zone next" type="button" aria-label="Próxima página"><span class="pdf-arrow">→</span></button>
    <button class="pdf-ampliar" type="button" aria-label="Ampliar esta página"></button>
    <div class="pdf-page-indicator" aria-live="polite">Página — / —</div>
    <div class="pdf-load-state">Carregando documento…</div>`;
  stage.prepend(viewer);

  const small=matchMedia('(max-width:760px)');
  const current=document.createElement('div');
  current.className='pdf-atual';
  document.querySelector('#pdf .pdf-menu-shell')?.append(current);
  const zoom=document.createElement('dialog');
  zoom.className='pdf-tela';
  zoom.setAttribute('aria-label','Página ampliada');
  zoom.innerHTML=`<div class="pdf-tela-barra"><span aria-live="polite"></span>
    <button type="button" data-zoom="-1" aria-label="Página anterior">←</button>
    <button type="button" data-zoom="1" aria-label="Próxima página">→</button>
    <button type="button" data-zoom="close">Fechar</button></div>
    <div class="pdf-tela-folha" tabindex="0" aria-label="Arraste para ver a página inteira"><canvas></canvas></div>`;
  document.body.append(zoom);

  const canvas=viewer.querySelector('#pdfPageCanvas');
  const prev=viewer.querySelector('.prev');
  const next=viewer.querySelector('.next');
  const indicator=viewer.querySelector('.pdf-page-indicator');
  const loadState=viewer.querySelector('.pdf-load-state');
  const note=stage.querySelector('.stage-note');

  let pdfjsLib;
  try{
    pdfjsLib=await import('https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.min.mjs');
    pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs';
  }catch(err){
    console.error('[PDF click viewer] pdf.js load failed',err);
    loadState.textContent='Não foi possível carregar o visualizador';
    return;
  }

  let doc=null,pageNo=1,rendering=false,pending=false,loadToken=0,activeKey='manual';
  const documentTasks=new Map();
  function loadCachedDocument(key){
    const existing=documentTasks.get(key);
    if(existing)return existing.promise;
    const url=key==='manual'?'/assets/docs/mensagem-studio-manual-identidade-visual.pdf?v=20261219-manual-64p':PDF_PROXY+encodeURIComponent(key);
    const task=pdfjsLib.getDocument({url,rangeChunkSize:262144});
    const promise=task.promise.catch(error=>{
      if(documentTasks.get(key)?.task===task){
        documentTasks.delete(key);
        const cleanup=task.destroy?.();
        if(cleanup?.catch)cleanup.catch(()=>{});
      }
      throw error;
    });
    documentTasks.set(key,{task,promise});
    return promise;
  }
  addEventListener('pagehide',event=>{
    if(event.persisted)return;
    for(const {task} of documentTasks.values()){
      const cleanup=task.destroy?.();
      if(cleanup?.catch)cleanup.catch(()=>{});
    }
    documentTasks.clear();
  });
  function syncUi(){
    const total=doc?.numPages||0;
    indicator.textContent=total?`Página ${pageNo} / ${total}`:'Página — / —';
    prev.disabled=!doc||pageNo<=1;
    next.disabled=!doc||pageNo>=total;
    zoom.querySelector('span').textContent=`Página ${pageNo} / ${total}`;
    zoom.querySelector('[data-zoom="-1"]').disabled=prev.disabled;
    zoom.querySelector('[data-zoom="1"]').disabled=next.disabled;
    const name=tabs.querySelector('button.active')?.textContent.trim()||'PDF';
    current.innerHTML='<b></b><small></small>';
    current.firstChild.textContent=name;
    current.lastChild.textContent=total?`${total} páginas · toque para ampliar`:'Carregando…';
  }

  async function renderPage(){
    if(!doc||rendering){pending=true;return}
    rendering=true;pending=false;
    try{
      const page=await doc.getPage(pageNo);
      const base=page.getViewport({scale:1});
      const maxW=Math.max(120,viewer.clientWidth-(small.matches?0:34));
      const maxH=small.matches?innerHeight*.72:Math.max(160,viewer.clientHeight-34);
      const cssScale=Math.min(maxW/base.width,maxH/base.height);
      const dpr=Math.min(window.devicePixelRatio||1,2);
      const viewport=page.getViewport({scale:cssScale*dpr});
      canvas.width=Math.max(1,Math.floor(viewport.width));
      canvas.height=Math.max(1,Math.floor(viewport.height));
      canvas.style.width=`${viewport.width/dpr}px`;
      canvas.style.height=`${viewport.height/dpr}px`;
      const ctx=canvas.getContext('2d',{alpha:false});
      await page.render({canvasContext:ctx,viewport}).promise;
      loadState.style.display='none';
      syncUi();
    }catch(err){
      console.error('[PDF click viewer] render failed',err);
      loadState.style.display='grid';
      loadState.textContent='Erro ao renderizar esta página';
    }finally{
      rendering=false;
      if(pending){pending=false;renderPage()}
    }
  }

  async function loadDocument(key){
    const token=++loadToken;
    activeKey=key;
    pageNo=1;doc=null;syncUi();
    loadState.style.display='grid';
    loadState.textContent='Carregando documento…';
    try{
      const loaded=await loadCachedDocument(key);
      if(token!==loadToken)return
      doc=loaded;pageNo=1;syncUi();
      if(note) note.textContent=`clique nas laterais · ${doc.numPages} páginas`;
      await renderPage();
    }catch(err){
      if(token!==loadToken)return;
      console.error('[PDF click viewer] load failed',err);
      loadState.textContent='Não foi possível abrir este PDF';
    }
  }

  function changePage(delta){
    if(!doc)return;
    const target=Math.max(1,Math.min(doc.numPages,pageNo+delta));
    if(target===pageNo)return;
    pageNo=target;syncUi();renderPage();
  }
  prev.addEventListener('click',()=>changePage(-1));
  next.addEventListener('click',()=>changePage(1));

  // Tela cheia: em pé, a página abre maior que a tela e desliza com o dedo; deitado, cabe inteira.
  let zoomTask=null;
  async function renderZoom(){
    if(!doc||!zoom.open)return;
    zoomTask?.cancel();
    const page=await doc.getPage(pageNo);
    if(!zoom.open)return;
    const sheet=zoom.querySelector('.pdf-tela-folha'),target=sheet.querySelector('canvas');
    const base=page.getViewport({scale:1});
    const fit=Math.min(sheet.clientWidth/base.width,sheet.clientHeight/base.height);
    const css=sheet.clientHeight>sheet.clientWidth?Math.min(fit*2.2,sheet.clientHeight/base.height):fit;
    const dpr=Math.min(devicePixelRatio||1,2);
    const viewport=page.getViewport({scale:css*dpr});
    target.width=Math.floor(viewport.width);target.height=Math.floor(viewport.height);
    target.style.width=`${viewport.width/dpr}px`;target.style.height=`${viewport.height/dpr}px`;
    target.style.justifySelf=viewport.width/dpr>sheet.clientWidth?'start':'center';
    sheet.scrollTo(0,0);
    zoomTask=page.render({canvasContext:target.getContext('2d',{alpha:false}),viewport});
    zoomTask.promise.catch(error=>{if(error?.name!=='RenderingCancelledException')console.error('[PDF zoom]',error)});
  }
  let swipe=null,swiped=false;
  const enlarge=viewer.querySelector('.pdf-ampliar');
  enlarge.addEventListener('touchstart',e=>{swiped=false;swipe=e.touches.length===1?[e.touches[0].clientX,e.touches[0].clientY]:null},{passive:true});
  enlarge.addEventListener('touchend',e=>{
    if(!swipe)return;
    const dx=e.changedTouches[0].clientX-swipe[0],dy=e.changedTouches[0].clientY-swipe[1];
    swipe=null;
    if(Math.abs(dx)<40||Math.abs(dx)<Math.abs(dy)*1.4)return;
    swiped=true;changePage(dx<0?1:-1);
  },{passive:true});
  enlarge.addEventListener('click',()=>{
    if(swiped){swiped=false;return}
    if(!doc)return;
    zoom.showModal();renderZoom();
  });
  zoom.addEventListener('click',e=>{
    const action=e.target.closest('[data-zoom]')?.dataset.zoom;
    if(!action)return;
    if(action==='close'){zoom.close();return}
    changePage(Number(action));renderZoom();
  });
  addEventListener('resize',()=>{if(zoom.open)renderZoom()},{passive:true});

  tabs.addEventListener('click',e=>{
    const btn=e.target.closest('button[data-pdf]');
    if(!btn)return;
    const key=PDF_KEYS[btn.dataset.pdf];
    if(key){
      stage.classList.remove('pdf-drive-mode');
      legacy.setAttribute('aria-hidden','true');
      legacy.tabIndex=-1;
      if(key!==activeKey) loadDocument(key);
      else if(note&&doc) note.textContent=`clique nas laterais · ${doc.numPages} páginas`;
      return;
    }
    stage.classList.add('pdf-drive-mode');
    legacy.removeAttribute('aria-hidden');
    legacy.tabIndex=0;
    const pages=btn.dataset.pages;
    const label=(btn.textContent||'PDF').trim();
    if(note) note.textContent=pages?`${label} · ${pages} páginas`:label;
  });

  let resizeRaf=0,seenWidth=0;
  new ResizeObserver(()=>{if(!doc||(small.matches&&viewer.clientWidth===seenWidth))return;seenWidth=viewer.clientWidth;cancelAnimationFrame(resizeRaf);resizeRaf=requestAnimationFrame(()=>renderPage())}).observe(viewer);
  syncUi();
  await loadDocument('manual');
}

if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',bootPdfClickViewer,{once:true});
else bootPdfClickViewer();
