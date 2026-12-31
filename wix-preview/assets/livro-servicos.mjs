// Caderno 3D de Serviços: flutua na cena e vira as folhas pelos botões, arrastando ou pelo teclado.
// A geometria e as poses da virada vêm do arquivo do Blender (assets/caderno-3d).
const livro=document.getElementById('livroServicos');
if(livro?.classList.contains('is-live'))iniciar();

function iniciar(){
  const palco=livro.querySelector('.livro-palco');
  const vaga=livro.querySelector('.livro-vaga');
  const canvas=livro.querySelector('.livro-canvas');
  const fotos=[...vaga.querySelectorAll('img')];
  const folhas=[...livro.querySelectorAll('.livro-folha')];
  const passos=[...livro.querySelectorAll('.livro-passos button')];
  const setas=[...livro.querySelectorAll('.livro-seta')];
  const aviso=livro.querySelector('.livro-aviso');
  const calmo=matchMedia('(prefers-reduced-motion: reduce)');
  const ULTIMA=folhas.length-1;
  let atual=0,cena=null;

  function mostrar(i,avisar=true){
    atual=Math.min(ULTIMA,Math.max(0,i));
    folhas.forEach((f,n)=>{f.classList.toggle('is-on',n===atual);f.inert=n!==atual;});
    fotos.forEach((f,n)=>f.classList.toggle('is-on',n===atual));
    passos.forEach((b,n)=>n===atual?b.setAttribute('aria-current','true'):b.removeAttribute('aria-current'));
    // aria-disabled mantém o foco do teclado no botão quando chega à ponta do caderno
    setas[0].setAttribute('aria-disabled',atual===0);
    setas[1].setAttribute('aria-disabled',atual===ULTIMA);
    if(avisar)aviso.textContent=`Páginas ${atual*2+1} e ${atual*2+2} de ${folhas.length*2}`;
    cena?.acordar();
  }
  setas[0].addEventListener('click',()=>{if(atual>0)mostrar(atual-1);});
  setas[1].addEventListener('click',()=>{if(atual<ULTIMA)mostrar(atual+1);});
  passos.forEach((b,n)=>b.addEventListener('click',()=>mostrar(n)));
  palco.addEventListener('keydown',e=>{
    const passo=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;
    if(!passo||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
    e.preventDefault();
    mostrar(atual+passo);
  });

  // Arrastar na horizontal conduz a folha; a rolagem vertical da página continua livre.
  let arrasto=null;
  vaga.addEventListener('pointerdown',e=>{
    if(e.button)return;
    arrasto={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,t:performance.now(),ativo:false};
  });
  vaga.addEventListener('pointermove',e=>{
    if(!arrasto||e.pointerId!==arrasto.id)return;
    arrasto.dx=e.clientX-arrasto.x;
    if(!arrasto.ativo&&Math.abs(arrasto.dx)>8&&Math.abs(arrasto.dx)>Math.abs(e.clientY-arrasto.y)){
      arrasto.ativo=true;
      vaga.setPointerCapture(e.pointerId);
      vaga.classList.add('is-puxando');
    }
    if(arrasto.ativo)cena?.puxar(arrasto.dx/(vaga.clientWidth*.8));
  });
  function soltar(e){
    if(!arrasto||e.pointerId!==arrasto.id)return;
    const {dx,ativo,t}=arrasto,rapido=performance.now()-t<350&&Math.abs(dx)>30;
    arrasto=null;
    vaga.classList.remove('is-puxando');
    cena?.puxar(0);
    if(e.type==='pointercancel')return;
    if(ativo){
      if(rapido||Math.abs(dx)>vaga.clientWidth*.24)mostrar(atual-Math.sign(dx));
    }else{
      const r=vaga.getBoundingClientRect();
      mostrar(atual+(e.clientX>r.left+r.width/2?1:-1));
    }
  }
  vaga.addEventListener('pointerup',soltar);
  vaga.addEventListener('pointercancel',soltar);

  mostrar(0,false);
  const chegar=new IntersectionObserver(([e])=>{
    if(!e.isIntersecting)return;
    chegar.disconnect();
    // Sem WebGL ou com falha de rede ficam as três imagens, com os mesmos botões.
    montar().then(c=>{cena=c;}).catch(erro=>console.warn('Caderno 3D indisponível, usando imagens.',erro));
  },{rootMargin:'100% 0px'});
  chegar.observe(livro);

  async function montar(){
    if(navigator.connection?.saveData)throw new Error('economia de dados');
    const base=new URL('./caderno-3d/',import.meta.url),v='?v=20261231-1';
    const arquivo=async(n,tipo)=>{
      const r=await fetch(new URL(n+v,base));
      if(!r.ok)throw new Error(`${n}: ${r.status}`);
      return r[tipo]();
    };
    const [T,mapa,bin]=await Promise.all([
      import('./motion/vendor/three/three.module.min.js'),arquivo('caderno.json','json'),arquivo('caderno.bin','arrayBuffer')
    ]);
    const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'});
    renderer.toneMapping=T.ACESFilmicToneMapping;
    renderer.toneMappingExposure=1.02;
    renderer.shadowMap.enabled=true;
    renderer.shadowMap.type=T.PCFShadowMap;
    const scene=new T.Scene();
    const camera=new T.PerspectiveCamera(24,1,.2,6);
    scene.environment=estudio(T,renderer);
    scene.environmentIntensity=.62;
    const luz=new T.DirectionalLight(0xfff1dc,2.3);
    luz.position.set(-.55,.75,1.1);
    luz.castShadow=true;
    luz.shadow.mapSize.set(1024,1024);
    Object.assign(luz.shadow.camera,{left:-.36,right:.36,top:.36,bottom:-.36,near:.3,far:2.6});
    luz.shadow.normalBias=.0015;
    luz.shadow.radius=5;
    const contra=new T.DirectionalLight(0x9db8ff,.55);
    contra.position.set(1,-.35,.25);
    scene.add(luz,contra);

    const lerTextura=new T.TextureLoader();
    const textura=async(n,cor=true)=>{
      const t=await lerTextura.loadAsync(new URL(n+v,base).href);
      if(cor)t.colorSpace=T.SRGBColorSpace;
      t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
      return t;
    };
    const [s1,s2,s3,s4,s5,s6,capa,couro]=await Promise.all([
      ...[1,2,3,4,5,6].map(n=>textura(`s${n}.webp`)),textura('capa.webp'),textura('couro.webp',false)
    ]);
    for(const t of [s3,s5]){t.wrapS=T.RepeatWrapping;t.repeat.x=-1;t.offset.x=1;}
    couro.wrapS=couro.wrapT=T.RepeatWrapping;
    couro.repeat.set(3,2);
    const papel=(map,side=T.FrontSide)=>new T.MeshStandardMaterial({map,side,roughness:.92,envMapIntensity:.75});
    const liso=(r,g,b,roughness,extra={})=>new T.MeshStandardMaterial({color:new T.Color(r,g,b),roughness,side:T.DoubleSide,...extra});
    const materiais={
      Mat_S01_Design_Audiovisual:papel(s1),
      Mat_S06_Assinatura_MS:papel(s6),
      Mat_Miolo_Folhas_Bordas:liso(.72,.64,.5,.9),
      Mat_Folha_Leque_Algodao:liso(.8,.71,.57,.9),
      Mat_Cabeceado_Seda_Ouro:liso(1,.66,.09,.42,{metalness:.35}),
      Mat_Capa_Couro_PBR_Marinho:new T.MeshStandardMaterial({map:capa,bumpMap:couro,bumpScale:.1,roughness:.62,envMapIntensity:.5}),
      Mat_Fita_Seda_AmareloMS:liso(1,.7,.02,.45),
      Mat_Guarda_Papel_Marinho:liso(.03,.06,.17,.8),
      Mat_Costura_AzulRoyal:liso(.017,.114,.775,.6)
    };
    const caderno=new T.Group(),eixo=new T.Group();
    eixo.add(caderno);
    scene.add(eixo);
    const q=mapa.q;
    const posicoes=([o,n])=>{
      const de=new Int16Array(bin,o,n),para=new Float32Array(n);
      for(let i=0;i<n;i++)para[i]=de[i]*q;
      return para;
    };
    for(const p of mapa.parts){
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.BufferAttribute(posicoes(p.p),3));
      g.setAttribute('normal',new T.BufferAttribute(new Int8Array(bin,...p.n),3,true));
      g.setAttribute('uv',new T.BufferAttribute(new Float32Array(bin,...p.u),2));
      g.setIndex(new T.BufferAttribute(new Uint16Array(bin,...p.i),1));
      const m=new T.Mesh(g,materiais[p.name]);
      m.castShadow=m.receiveShadow=true;
      caderno.add(m);
    }
    const viradas=mapa.sheets.map((s,n)=>{
      const poses=s.poses.map(posicoes),g=new T.BufferGeometry();
      const pos=new T.BufferAttribute(poses[0].slice(),3).setUsage(T.DynamicDrawUsage);
      g.setAttribute('position',pos);
      g.setAttribute('uv',new T.BufferAttribute(new Float32Array(bin,...s.u),2));
      g.setIndex(new T.BufferAttribute(new Uint16Array(bin,...s.i),1));
      const faces=n?[s4,s5]:[s2,s3];
      faces.forEach((map,verso)=>{
        const m=new T.Mesh(g,papel(map,verso?T.BackSide:T.FrontSide));
        m.castShadow=!verso;
        m.receiveShadow=true;
        m.frustumCulled=false;
        caderno.add(m);
      });
      const folha={p:0,desenhado:-1,desenhar(){
        if(this.p===this.desenhado)return;
        this.desenhado=this.p;
        const x=this.p*(poses.length-1),i=Math.min(poses.length-2,Math.floor(x)),f=x-i,a=poses[i],b=poses[i+1],para=pos.array;
        for(let k=0;k<para.length;k++)para[k]=a[k]+(b[k]-a[k])*f;
        pos.needsUpdate=true;
        g.computeVertexNormals();
      }};
      folha.desenhar();
      return folha;
    });

    const alvo={x:0,y:0},olhar={x:0,y:0};
    let raf=0,visivel=false,antes=0,relogio=0,puxada=0;
    function medir(){
      const a=palco.getBoundingClientRect(),b=vaga.getBoundingClientRect();
      const w=Math.round(a.width),h=Math.round(a.height);
      if(!w||!h||!b.width)return;
      renderer.setPixelRatio(Math.min(devicePixelRatio||1,w<800?2:1.75));
      renderer.setSize(w,h,false);
      camera.aspect=w/h;
      // A câmera fica centrada no caderno e o quadro é deslocado: ele ocupa a vaga sem recorte nas bordas.
      const unidadesPorPx=.54/b.width;
      camera.position.set(0,0,h*unidadesPorPx/2/Math.tan(T.MathUtils.degToRad(camera.fov/2)));
      camera.near=Math.max(.05,camera.position.z-1);
      camera.far=camera.position.z+1;
      camera.setViewOffset(w,h,w/2-(b.left-a.left+b.width/2),h/2-(b.top-a.top+b.height/2),w,h);
      acordar();
    }
    function quadro(agora){
      raf=0;
      const dt=Math.min(.05,(agora-antes)/1000||0);
      antes=agora;
      const parado=calmo.matches;
      let mexendo=false;
      viradas.forEach((s,n)=>{
        let meta=atual>n?1:0,direta=false;
        if(puxada<0&&n===atual||puxada>0&&n===atual-1){
          meta=puxada<0?Math.min(1,-puxada):Math.max(0,1-puxada);
          direta=true;
        }
        // Uma folha só sai depois que a vizinha abriu caminho.
        const presa=meta>s.p?n>0&&viradas[n-1].p<.45:n<viradas.length-1&&viradas[n+1].p>.55;
        if(presa&&!parado){mexendo=true;return;}
        const falta=meta-s.p,passo=parado?1:dt/(direta?.35:1.25);
        s.p=Math.abs(falta)<=passo?meta:s.p+Math.sign(falta)*passo;
        if(s.p!==meta)mexendo=true;
        s.desenhar();
      });
      if(!parado)relogio+=dt;
      const macio=1-Math.exp(-dt*5);
      olhar.x+=(alvo.x-olhar.x)*macio;
      olhar.y+=(alvo.y-olhar.y)*macio;
      eixo.position.set(0,.012+Math.sin(relogio*1.05)*.0075,Math.sin(relogio*.7)*.006);
      eixo.rotation.set(-.42+Math.sin(relogio*.8)*.022+olhar.y*.12,Math.sin(relogio*.6)*.035+olhar.x*.2,-.035+Math.sin(relogio*.5)*.012);
      renderer.render(scene,camera);
      if(visivel&&(!parado||mexendo))raf=requestAnimationFrame(quadro);
    }
    function acordar(){
      if(raf||!visivel||document.hidden)return;
      antes=performance.now();
      raf=requestAnimationFrame(quadro);
    }
    palco.addEventListener('pointermove',e=>{
      if(e.pointerType!=='mouse'||calmo.matches)return;
      const r=vaga.getBoundingClientRect();
      alvo.x=Math.max(-1,Math.min(1,(e.clientX-r.left-r.width/2)/r.width));
      alvo.y=Math.max(-1,Math.min(1,(e.clientY-r.top-r.height/2)/r.height));
    });
    palco.addEventListener('pointerleave',()=>{alvo.x=alvo.y=0;});
    canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();livro.classList.remove('has-3d');});
    canvas.addEventListener('webglcontextrestored',()=>{livro.classList.add('has-3d');acordar();});
    document.addEventListener('visibilitychange',acordar);
    calmo.addEventListener('change',acordar);
    new ResizeObserver(medir).observe(palco);
    new ResizeObserver(medir).observe(vaga);
    new IntersectionObserver(([e])=>{visivel=e.isIntersecting;acordar();},{rootMargin:'10% 0px'}).observe(palco);
    medir();
    await renderer.compileAsync(scene,camera);
    renderer.render(scene,camera);
    livro.classList.add('has-3d');
    return {acordar,puxar(p){puxada=p;acordar();}};
  }
}

// Luz de estúdio feita aqui mesmo: três painéis claros num ambiente azul-marinho.
function estudio(T,renderer){
  const s=new T.Scene(),geo=new T.BoxGeometry();
  s.add(new T.Mesh(geo,new T.MeshBasicMaterial({color:0x32405e,side:T.BackSide})).translateZ(0));
  s.children[0].scale.setScalar(10);
  for(const [x,y,z,w,h,cor,forca] of [[-3,3,3,3,2,0xfff3e0,9],[3.5,1,2,1.2,4,0xbfd2ff,6],[0,-3.5,1,5,.6,0xffe9cc,1.6]]){
    const m=new T.Mesh(geo,new T.MeshBasicMaterial({color:new T.Color(cor).multiplyScalar(forca)}));
    m.position.set(x,y,z);
    m.scale.set(w,h,.1);
    m.lookAt(0,0,0);
    s.add(m);
  }
  const p=new T.PMREMGenerator(renderer),alvo=p.fromScene(s,.03);
  p.dispose();
  return alvo.texture;
}
