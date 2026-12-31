// Livro animado de Serviços: a rolagem escolhe o quadro do filme. Nas páginas paradas o tempo
// anda devagar; entre elas a folha vira. Sem filme, as três imagens fazem o mesmo papel.
const livro=document.getElementById('livroServicos');
if(livro?.classList.contains('is-live')){
  const palco=livro.querySelector('.livro-palco');
  const midia=livro.querySelector('.livro-midia');
  const video=midia.querySelector('video');
  const fotos=[...midia.querySelectorAll('img')];
  const folhas=[...livro.querySelectorAll('.livro-folha')];
  const passos=[...livro.querySelectorAll('.livro-passos button')];
  const paginas=[...midia.querySelectorAll('.livro-pagina')];
  const largo=matchMedia('(min-width:1024px) and (min-aspect-ratio:11/10)');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  // [progresso da rolagem, segundo do filme]
  const MAPA=[[0,0],[.18,1.5],[.4,5.3],[.6,6.3],[.82,9.3],[1,11.9]];
  const PARADAS=[.07,.5,.93];
  const clamp=n=>Math.min(1,Math.max(0,n));
  const tempo=p=>{
    for(let i=1;i<MAPA.length;i++){
      const [a,ta]=MAPA[i-1],[b,tb]=MAPA[i];
      if(p<=b)return ta+(tb-ta)*(p-a)/(b-a);
    }
    return MAPA.at(-1)[1];
  };
  let raf=0,atual=-1,agora=0,perto=false,fonte='';
  const curso=()=>Math.max(1,livro.offsetHeight-palco.offsetHeight);
  const progresso=()=>clamp(-livro.getBoundingClientRect().top/curso());

  function carregar(){
    if(navigator.connection?.saveData)return;
    const nova=largo.matches?video.dataset.largo:video.dataset.celular;
    if(nova===fonte)return;
    fonte=nova;
    midia.classList.remove('has-video');
    video.src=nova;
    video.load();
  }
  video.addEventListener('loadeddata',()=>{
    // o iPhone só desenha quadros buscados depois de um play() silencioso
    Promise.resolve(video.play()).then(()=>video.pause()).catch(()=>{}).finally(()=>{
      agora=tempo(progresso());
      video.addEventListener('seeked',()=>midia.classList.add('has-video'),{once:true});
      video.currentTime=agora+.001;
      pedir();
    });
  });
  video.addEventListener('error',()=>midia.classList.remove('has-video'));

  function mostrar(i){
    if(i===atual)return;
    atual=i;
    folhas.forEach((f,n)=>{f.classList.toggle('is-on',n===i);f.inert=n!==i;});
    fotos.forEach((f,n)=>f.classList.toggle('is-on',n===i));
    passos.forEach((b,n)=>n===i?b.setAttribute('aria-current','true'):b.removeAttribute('aria-current'));
    const links=folhas[i].querySelectorAll('a');
    paginas.forEach((a,n)=>{a.href=links[n].href;});
  }
  function quadro(){
    raf=0;
    const p=progresso(),alvo=tempo(p);
    mostrar(alvo<3.7?0:alvo<7.8?1:2);
    const virando=(p>.18&&p<.4)||(p>.6&&p<.82);
    paginas.forEach(a=>{a.hidden=virando;});
    const falta=alvo-agora;
    agora=Math.abs(falta)<.02?alvo:agora+falta*.22;
    if(video.readyState>=2&&!video.seeking&&Math.abs(video.currentTime-agora)>.016)video.currentTime=agora;
    if(perto&&agora!==alvo)pedir();
  }
  function pedir(){if(!raf)raf=requestAnimationFrame(quadro);}

  passos.forEach((b,n)=>b.addEventListener('click',()=>{
    scrollTo({top:livro.getBoundingClientRect().top+scrollY+PARADAS[n]*curso(),behavior:'smooth'});
  }));
  addEventListener('scroll',()=>{if(perto)pedir();},{passive:true});
  addEventListener('resize',pedir,{passive:true});
  addEventListener('pageshow',pedir);
  largo.addEventListener('change',()=>{if(fonte)carregar();pedir();});
  motion.addEventListener('change',()=>{
    livro.classList.toggle('is-live',!motion.matches);
    folhas.forEach((f,n)=>{f.inert=!motion.matches&&n!==atual;});
    window.ScrollTrigger?.refresh();
  });
  new IntersectionObserver(([e])=>{
    perto=e.isIntersecting;
    if(perto){carregar();pedir();}
  },{rootMargin:'120% 0px'}).observe(livro);
  mostrar(0);
  pedir();
}
