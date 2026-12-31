const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const home=read('index.html');
const services=read('servicos/index.html');
const part=(s,start,end)=>s.slice(s.indexOf(start),s.indexOf(end,s.indexOf(start)));
function fixture(){
  const nodes=new Map();
  function element(){
    const classes=new Set();
    return {
      style:{setProperty(){}}, dataset:{}, classList:{add:s=>classes.add(s),remove:s=>classes.delete(s),contains:s=>classes.has(s),toggle(){}},
      offsetTop:0,offsetHeight:900,hidden:false,focus(){},contains(){return false},cloneNode:element,
      querySelector:get,querySelectorAll:()=>[],addEventListener(name,fn){this[name]=fn},
      setAttribute(){},hasAttribute(){return false},removeAttribute(){},append(){},insertBefore(){}
    };
  }
  function get(id){
    const key=id.replace(/^#/,'');
    if(!nodes.has(key))nodes.set(key,element());
    return nodes.get(key);
  }
  const handlers={},frames=[],log=[];
  const location=new URL('https://mensagemstudio.shop/servicos/?utm_source=teste');
  const ctx={WebGL2RenderingContext:class {},URL,URLSearchParams,location,history:{replaceState(a,b,url){location.href=new URL(url,location).href}},
    scrollY:0,innerHeight:900,scrollTo({top}){ctx.scrollY=top},dispatchEvent(){},Event,
    matchMedia:()=>({matches:false}),MSAnalytics:{event(name){log.push(name)}},
    document:{addEventListener(){},querySelector:get, getElementById:get, createElement:element, body:element(),documentElement:element()},
    getComputedStyle:()=>({getPropertyValue:()=>''}), requestAnimationFrame(fn){frames.push(fn);return frames.length},
    setTimeout(fn){handlers.timeout=fn;return 1},clearTimeout(){},addEventListener(k,fn){handlers[k]=fn}
  };
  ctx.window=ctx;
  const flush=()=>{for(let i=0;i<10&&frames.length;i++)frames.shift()();assert.equal(frames.length,0)};
  return {ctx,handlers,get,flush,log};
}

for(const mode of ['timeout','error','retry','reduced','ready','scroll','first-paint']){
  test('notebook scene • '+mode,()=>{
    const {ctx,get,handlers,flush}=fixture();
    const frame=get('cenaHero1Frame');
    frame.contentWindow={postMessage(){}};
    frame.dataset.src='./assets/cena-hero-1/visualizador.html';
    get('hero').offsetTop=3000;
    ctx.matchMedia=()=>({matches:mode==='reduced'});
    vm.runInNewContext(home.split('<script id="cena-hero-1-v4-bridge">')[1].split('</script>')[0],ctx);
    flush();
    const message=(type,visibleFrame)=>handlers.message({source:frame.contentWindow,data:{type,visibleFrame}});
    if(mode==='timeout')handlers.timeout();
    if(mode==='error'||mode==='retry')message('MS_CENA_HERO_ERROR',false);
    if(mode==='retry'){
      handlers.timeout();
      assert.equal(frame.src,frame.dataset.src);
    }
    if(mode==='ready'||mode==='retry')message('MS_CENA_HERO_READY',true);
    if(mode==='first-paint')message('MS_CENA_HERO_READY',false);
    flush();
    const ready=mode==='ready'||mode==='retry';
    assert.equal(ctx.MSCenaHero.ready,ready);
    assert.equal(ctx.MSCenaHero.metrics().gateVisible,!ready);
    ctx.scrollY=545;handlers.scroll();flush();
    assert.equal(ctx.scrollY,ready?545:0);
  });
}
test('briefing opens repeatedly and only counts visible transitions',()=>{
  const {ctx,get,log,flush}=fixture();
  const code='const SERVICES=['+services.split('const SERVICES=[')[1].split('</script>')[0];
  vm.runInNewContext(code,ctx);
  const link=get('a[href="#briefing"]');
  for(let i=0;i<3;i++){
    link.click({preventDefault(){}});
    assert.equal(get('drawer').inert,false);
    get('cartBtn').onclick();
    get('closeBtn').onclick();
    assert.equal(get('drawer').inert,true);
    assert.equal(ctx.location.hash,'');
    assert.equal(ctx.location.search,'?utm_source=teste');
  }
  get('heroQuote').onclick();
  get('closeBtn').onclick();
  get('cartBtn').onclick();
  flush();
  assert.equal(log.filter(x=>x==='briefing_open').length,3);
  assert.equal(log.filter(x=>x==='quote_open').length,5);
  assert.doesNotMatch(read('global-ui.js'),/event\('(briefing|quote)_open'/);
});
test('the carousel covers every category once',()=>{
  const cards=vm.runInNewContext(part(read('home-runtime.js'),'const AREAS=','function addStyles')+';AREAS');
  const categories=JSON.parse(services.match(/const CAT_ANCHORS=(\{.*?\});/)[1]);
  assert.deepEqual(Array.from(cards,c=>Number(c[0])).sort((a,b)=>a-b),Object.values(categories).sort((a,b)=>a-b));
  const mobile = [...home.matchAll(/class="ms-mobile-service-card" href="(?:\.\/|\/)servicos\/#cat-(\d+)"><h3>([^<]+)<\/h3>/g)];
  assert.deepEqual(Object.fromEntries(mobile.map(([,id,title])=>[title, Number(id)])), categories);
  assert.doesNotMatch(read('home-round2.js')+read('home-round2d.js'),/card\.href = SERVICES_URL|open\(SERVICES_URL/);
});
test('installer event reflects the published version',()=>{
  const {ctx,get,log}=fixture();
  ctx.location.pathname='/motion-transitions/';
  ctx.MS_ANALYTICS_CONFIG={enabled:true,ga4MeasurementId:'test'};
  ctx.document.querySelectorAll=()=>[];
  ctx.gtag=(t,n,p)=>{if(n==='installer_download_click')log.push(p.version)};
  const html=read('motion-transitions/index.html');
  vm.runInNewContext(read('assets/film-events.js'),ctx);
  get('a.download').click({currentTarget:new URL(html.match(/class="download" href="([^"]+)"/)[1])});
  assert.deepEqual(log,[html.match(/Versão (\d+\.\d+\.\d+)/)[1]]);
});
test('all category links filter the catalog and open details on demand',()=>{
  const {ctx,get,handlers,flush}=fixture();
  const code='const SERVICES=['+services.split('const SERVICES=[')[1].split('</script>')[0];
  ctx.location.hash='#cat-13';
  vm.runInNewContext(code,ctx);
  assert.match(get('catalog').innerHTML,/Comercial completo/);
  const categories=JSON.parse(services.match(/const CAT_ANCHORS=(\{.*?\});/)[1]);
  for(const [cat,id] of Object.entries(categories)){
    ctx.location.hash='#cat-'+id;
    get('cat-'+id).scrollIntoView=()=>{};
    handlers.hashchange();
    flush();
    const html=get('catalog').innerHTML;
    assert.equal((html.match(/data-service-category=/g)||[]).length,1);
    assert.ok(html.includes('data-service-category="'+cat+'"'));
    assert.ok(!html.includes('class="detail-block"'));
    for(const [,idx] of html.matchAll(/data-service-card="(\d+)"/g)){
      const details=vm.runInNewContext('detailContent(SERVICES['+idx+'])',ctx);
      assert.match(details,/O que você recebe/);
      assert.doesNotMatch(details,/undefined/);
    }
  }
});
