import * as THREE from 'three';
import {uniforms} from './casa-melhorias.mjs?v=20261227-casa-jornada';

// Vitrola, café passado na hora, luneta e a Jornada do Herói.
// Tudo é gerado por código: nenhum áudio, modelo ou textura a mais para baixar.

const V=(x,y,z)=>new THREE.Vector3(x,y,z),PI=Math.PI;
const calmo=matchMedia('(prefers-reduced-motion:reduce)').matches;

// Os doze estágios na leitura que Christopher Vogler fez de Campbell.
// `p` é o lugar do selo na casa; o chamado não flutua: acontece ao abrir um livro.
export const ESTAGIOS=[
 {t:'O mundo comum',s:'Cozinha',d:'Procure na cozinha',p:[4.55,.055,-5.6],x:'Toda história começa onde a vida parece igual a ontem.'},
 {t:'O chamado à aventura',s:'Sala',d:'Abra um dos livros da mesa',x:'Um livro aberto já é um convite para sair do lugar.'},
 {t:'A recusa do chamado',s:'Suíte',d:'Procure na primeira suíte',p:[-.9,.062,3.3],x:'Antes de partir, o herói prefere a cama feita.'},
 {t:'O encontro com o mentor',s:'Escritório',d:'Suba até o escritório',p:[12.0,4.207,-4.9],x:'Alguém que já fez o caminho mostra por onde começar.'},
 {t:'A travessia do limiar',s:'Escada',d:'Procure ao pé da escada',p:[4.0,.055,-.85],x:'O primeiro degrau separa quem imagina de quem vai.'},
 {t:'Testes, aliados e inimigos',s:'Garagem',d:'Procure na garagem',p:[11.2,4.207,3.7],x:'No caminho se descobre com quem se pode contar.'},
 {t:'A aproximação da caverna',s:'Galeria',d:'Atravesse a galeria do corredor',p:[6.25,.063,9.4],x:'O corredor estreita e o que importa fica mais perto.'},
 {t:'A provação',s:'Piscina',d:'Mergulhe na piscina',p:[-12.0,.02,1.5],x:'Só atravessa quem aceita molhar os pés.'},
 {t:'A recompensa',s:'Closet',d:'Procure no closet',p:[.4,.062,20.2],x:'Depois da prova, o herói veste o que conquistou.'},
 {t:'O caminho de volta',s:'Cabana',d:'Procure perto da cabana, lá fora',p:[-8.9,.107,-3.6],x:'Voltar também é uma travessia.'},
 {t:'A ressurreição',s:'Banho',d:'Procure no banho da primeira suíte',p:[-1.0,.062,10.4],x:'Quem partiu não é mais quem chega.'},
 {t:'O retorno com o elixir',s:'Terraço do anel',d:'Suba até o anel, no terraço sul',p:[-.05,4.207,5.9],x:'O que se aprende no caminho só vale quando é dividido.'}
];

const SELO_ALTURA=1.18,TAU=PI*2;

// ---- Som: um pequeno conjunto tocado ao vivo pelo navegador ---------------
// Composição própria; só nasce depois que o visitante liga a vitrola.
function criarSom(){
 let ctx=null,saida=null,chiado=null,proxima=0,passo=0,ligado=false,volume=0;
 const nota=m=>440*2**((m-69)/12),ACORDES=[[50,57,60,65,69],[43,53,59,64,69],[48,55,59,64,67],[45,55,60,64,71]],MELODIA=[76,null,74,72,null,69,null,72,74,null,71,null,67,null,69,null,71,72,null,67,null,64,null,null,69,null,72,71,null,67,64,null];
 function abrir(){
  if(ctx)return;const A=window.AudioContext||window.webkitAudioContext;if(!A)return;
  ctx=new A();saida=ctx.createGain();saida.gain.value=0;const f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=2600;const c=ctx.createDynamicsCompressor();f.connect(saida);saida.connect(c);c.connect(ctx.destination);saida.entrada=f;
  const n=ctx.sampleRate*2,b=ctx.createBuffer(1,n,ctx.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*.012+(Math.random()<.00012?(Math.random()-.5)*.5:0);
  chiado=ctx.createBufferSource();chiado.buffer=b;chiado.loop=true;chiado.connect(f);chiado.start();
 }
 function toque(freq,t,dur,forca,tipo='sine',destino=saida.entrada){const o=ctx.createOscillator(),g=ctx.createGain();o.type=tipo;o.frequency.value=freq;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(forca,t+.012);g.gain.exponentialRampToValueAtTime(.0004,t+dur);o.connect(g);g.connect(destino);o.start(t);o.stop(t+dur+.05);}
 function agendar(){
  const T=.42;if(proxima<ctx.currentTime)proxima=ctx.currentTime+.08;
  while(proxima<ctx.currentTime+.6){const i=passo%32,a=ACORDES[Math.floor(i/8)],t=proxima+(i%2?.05:0);
   if(i%8===0){toque(nota(a[0]-12),t,2.6,.20);for(let k=1;k<5;k++)toque(nota(a[k]),t+k*.022,3.2,.050,'triangle');}
   if(i%8===5)for(let k=1;k<4;k++)toque(nota(a[k]),t,1.0,.030,'triangle');
   if(i%8===4)toque(nota(a[0]),t,1.2,.11);
   const m=MELODIA[(i+(Math.floor(passo/32)%2)*8)%32];if(m&&passo%64<56){toque(nota(m),t,1.5,.065);toque(nota(m+12),t,.7,.012);}
   passo++;proxima+=T/2*1.0;}
 }
 document.addEventListener('visibilitychange',()=>{if(ctx&&document.hidden)ctx.suspend();});
 return{
  ligar(){abrir();if(!ctx)return false;ctx.resume();ligado=true;passo=0;proxima=0;return true;},
  // Silêncio garantido mesmo se a casa parar de ser desenhada logo depois.
  desligar(){ligado=false;volume=0;if(!ctx)return;saida.gain.cancelScheduledValues(ctx.currentTime);saida.gain.setTargetAtTime(0,ctx.currentTime,.18);setTimeout(()=>{if(!ligado)ctx.suspend();},1200);},
  sino(ordem=0){if(!ctx||!ligado)return;const t=ctx.currentTime+.01,b=[74,76,79,81,83,86][ordem%6];toque(nota(b),t,1.6,.10);toque(nota(b+7),t+.10,1.8,.07);toque(nota(b+12),t+.2,2.2,.05);},
  atualizar(dt,alvo){if(!ctx)return;const a=ligado&&!document.hidden?alvo:0;volume+=(a-volume)*Math.min(1,dt*3);saida.gain.setTargetAtTime(volume,ctx.currentTime,.08);if(ligado&&!document.hidden){if(ctx.state==='suspended')ctx.resume();agendar();}else if(volume<.004&&ctx.state==='running')ctx.suspend();},
  get estado(){return{ligado,volume,contexto:ctx?.state||null,passo};}
 };
}

// ---- Céu da luneta: a constelação de Hércules ------------------------------
// Ascensão reta (h), declinação (graus) e magnitude aparente das estrelas principais.
const HERCULES={a:[17.244,14.39,3.3],b:[16.504,21.49,2.8],g:[16.365,19.15,3.8],d:[17.250,24.84,3.1],e:[17.005,30.93,3.9],z:[16.688,31.60,2.8],n:[16.715,38.92,3.5],p:[17.251,36.81,3.1],q:[17.938,37.25,3.9],i:[17.658,46.01,3.8],x:[17.963,29.25,3.7],m:[17.774,27.72,3.4],l:[17.512,26.11,4.4],t:[16.329,46.31,3.9],f:[16.146,44.93,4.2],s:[16.568,42.44,4.2],r:[17.395,37.15,4.1],o:[18.126,28.76,3.8]};
const TRACOS=['ez','zn','np','pe','zb','bg','ed','da','dl','lm','mx','xo','pr','rq','qi','ns','st','tf'];
function criarHercules(yaw,elev){
 const g=new THREE.Group(),cr=17.1*PI/12,cd=31*PI/180,R=880,pos={},P=[],T=[],L=[];
 for(const[k,[ra,de,mag]]of Object.entries(HERCULES)){const a=ra*PI/12-cr,d=de*PI/180,c=Math.sin(cd)*Math.sin(d)+Math.cos(cd)*Math.cos(d)*Math.cos(a);
  // Projeção gnomônica vista de dentro: a ascensão reta cresce para a esquerda.
  pos[k]=V(-Math.cos(d)*Math.sin(a)/c*R*.42,(Math.cos(cd)*Math.sin(d)-Math.sin(cd)*Math.cos(d)*Math.cos(a))/c*R*.42,0);P.push(...pos[k].toArray());T.push(30-mag*4.6);}
 for(const s of TRACOS)L.push(...pos[s[0]].toArray(),...pos[s[1]].toArray());
 const gp=new THREE.BufferGeometry();gp.setAttribute('position',new THREE.Float32BufferAttribute(P,3));gp.setAttribute('tam',new THREE.Float32BufferAttribute(T,1));
 const forca={value:0},escala={value:1};
 const mp=new THREE.ShaderMaterial({name:'CASA_Estrelas_LED',transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{forca,escala,casaTempo:uniforms.casaTempo},vertexShader:'attribute float tam;uniform float escala,casaTempo;varying float b;void main(){b=.88+.12*sin(casaTempo*2.0+position.x);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);gl_PointSize=tam*escala*2.2;}',fragmentShader:'uniform float forca;varying float b;void main(){float d=length(gl_PointCoord-.5)*2.0;float a=((1.0-smoothstep(.10,.34,d))+.35*pow(max(0.0,1.0-d),2.5))*forca*b;gl_FragColor=vec4(vec3(1.0,.95,.82)*a,a);\n#include <colorspace_fragment>\n}'});
 const gl=new THREE.BufferGeometry();gl.setAttribute('position',new THREE.Float32BufferAttribute(L,3));
 const ml=new THREE.LineBasicMaterial({name:'CASA_Tracos_LED',color:0xffda27,transparent:true,opacity:0,depthWrite:false,fog:false});
 for(const o of[new THREE.LineSegments(gl,ml),new THREE.Points(gp,mp)]){o.frustumCulled=false;o.renderOrder=4;o.userData.semSombra=true;g.add(o);}
 g.name='CASA_Hercules';g.visible=false;g.userData.dir=V(0,0,-1).applyEuler(new THREE.Euler(elev,yaw,0,'YXZ'));g.rotation.set(elev,yaw,0,'YXZ');g.userData.R=R;
 g.userData.pintar=(k,h)=>{forca.value=k;ml.opacity=.55*k;escala.value=Math.max(.6,h/900);};return g;
}

function vapor(){
 const g=new THREE.BufferGeometry(),p=[],u=[];for(const a of[0,PI/2])for(const[q,v]of[[-1,0],[1,0],[1,1],[-1,0],[1,1],[-1,1]]){p.push(Math.cos(a)*q*.045,v*.26,Math.sin(a)*q*.045);u.push(q,v);}
 g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));
 const forca={value:0},m=new THREE.ShaderMaterial({name:'CASA_Vapor_Water',transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{forca,casaTempo:uniforms.casaTempo},vertexShader:'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',fragmentShader:'varying vec2 q;uniform float forca,casaTempo;void main(){float y=q.y,t=casaTempo;float x=q.x+.35*y*sin(y*7.0-t*1.8)+.18*y*sin(y*15.0-t*2.9);float a=(1.0-smoothstep(0.0,.34+.3*y,abs(x)))*smoothstep(0.0,.12,y)*(1.0-smoothstep(.35,1.0,y));gl_FragColor=vec4(vec3(.98,.96,.93),a*.42*forca);}'});
 const o=new THREE.Mesh(g,m);o.name='CASA_Vapor';o.visible=false;o.renderOrder=3;o.userData.semSombra=true;o.userData.forca=forca;return o;
}

function vagalumes(sorteio){
 const R=sorteio(913),n=130,p=new Float32Array(n*3),f=new Float32Array(n);
 for(let i=0;i<n;i++){const alto=i%4===0;p.set(alto?[-1+R()*6,4.5+R()*1.5,(R()<.5?-1:1)*(3+R()*8)]:[-9.4+R()*5.2,.3+R()*1.7,-20+R()*40],i*3);f[i]=R()*TAU;}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('fase',new THREE.BufferAttribute(f,1));
 const m=new THREE.ShaderMaterial({name:'CASA_Vagalumes_LED',transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{casaTempo:uniforms.casaTempo,casaNoite:uniforms.casaNoite},vertexShader:'attribute float fase;uniform float casaTempo,casaNoite;varying float a;void main(){vec3 p=position+vec3(sin(casaTempo*.31+fase*3.0),.45*sin(casaTempo*.47+fase*5.0),cos(casaTempo*.27+fase*2.0))*.55;vec4 v=modelViewMatrix*vec4(p,1.0);a=casaNoite*pow(max(0.0,sin(casaTempo*1.1+fase*4.0)),3.0);gl_Position=projectionMatrix*v;gl_PointSize=clamp(95.0/max(.5,-v.z),2.5,22.0);}',fragmentShader:'varying float a;void main(){float d=length(gl_PointCoord-.5)*2.0;float k=pow(max(0.0,1.0-d),2.2)*a;gl_FragColor=vec4(vec3(1.0,.80,.30)*k*2.2,k);\n#include <colorspace_fragment>\n}'});
 const o=new THREE.Points(g,m);o.name='CASA_Vagalumes';o.frustumCulled=false;o.visible=false;o.userData.semSombra=true;o.renderOrder=3;return o;
}

export function criarJornada({B,grupo,interacoes,dinamicos,api,nova,sorteio,mat,anel}){
 const {madeira,preto,latao,cromo,ceramica,bronze,cores,led,escura}=mat;
 const explorando=()=>!!api.explorando?.(),som=criarSom(),perto=(x,z,y)=>api.jogador?Math.hypot(api.jogador.x-x,api.jogador.z-z,(api.jogador.y-y)*2.2):99;
 const solto=(nome,material,pecas,semSombra)=>{const o=new THREE.Mesh(pecas,material);o.name=nome;o.castShadow=!semSombra;o.receiveShadow=true;o.userData.semSombra=!!semSombra;grupo.add(o);return o;};
 const cor=(g,c)=>{g=g.index?g.toNonIndexed():g;const k=new THREE.Color(c),a=new Float32Array(g.attributes.position.count*3);for(let i=0;i<a.length;i+=3)k.toArray(a,i);g.setAttribute('color',new THREE.BufferAttribute(a,3));return g;};
 const juntar=l=>{const o=new THREE.BufferGeometry();for(const[n,t]of[['position',3],['normal',3],['uv',2],['color',3]]){const s=l.map(g=>g.attributes[n].array),a=new Float32Array(s.reduce((x,y)=>x+y.length,0));let i=0;for(const x of s){a.set(x,i);i+=x.length;}o.setAttribute(n,new THREE.BufferAttribute(a,t));}return o;};

 // ---- Vitrola -------------------------------------------------------------
 {const x=6.89,y=.846,z=-10.62;B.em('vitrola');
  B.cx(madeira,x-.17,y+.012,z-.23,x+.17,y+.105,z+.23,{veio:'z',r:.012});for(const a of[-.13,.13])for(const b of[-.18,.18])B.cil(preto,x+a,y,z+b,y+.014,.016,.016,12);
  B.cx(latao,x-.172,y+.05,z-.12,x-.169,y+.056,z+.12);B.cil(latao,x-.11,y+.105,z+.185,y+.118,.013,.013,16);B.cil(preto,x-.01,y+.105,z-.045,y+.114,.158,.158,40);
  const p=[],vinil=new THREE.LatheGeometry([[.004,.0],[.15,.0],[.15,.004],[.06,.0045],[.058,.0035],[.004,.0035]].map(a=>new THREE.Vector2(...a)),48);p.push(cor(vinil,0x0b0b0d));
  for(let i=0;i<5;i++){const g=new THREE.RingGeometry(.070+i*.016,.0712+i*.016,48);g.rotateX(-PI/2);g.translate(0,.0052,0);p.push(cor(g,0x3a3a40));}
  for(const[a,c]of[[0,0xffda27],[PI,0x164dda]]){const g=new THREE.CircleGeometry(.054,24,a,PI);g.rotateX(-PI/2);g.translate(0,.0054,0);p.push(cor(g,c));}
  {const g=new THREE.CylinderGeometry(.004,.004,.014,10);g.translate(0,.007,0);p.push(cor(g,0xd8d8d8));}
  const disco=solto('CASA_Vinil_Seam',nova('CASA_Vinil_Seam',{vertexColors:true,roughness:.32}),juntar(p),true);disco.position.set(x-.01,y+.115,z-.045);
  // Braço: gira em torno da base e desce sobre o disco.
  const q=[];{const g=new THREE.CylinderGeometry(.013,.017,.05,16);g.translate(0,.012,0);q.push(cor(g,0xb58a4c));const h=new THREE.CylinderGeometry(.0042,.0042,.20,8);h.rotateX(PI/2);h.translate(0,.030,-.10);q.push(cor(h,0xd9d3c6));const k=new THREE.BoxGeometry(.017,.011,.032);k.translate(0,.024,-.205);q.push(cor(k,0x18181a));const c=new THREE.CylinderGeometry(.012,.012,.028,14);c.rotateX(PI/2);c.translate(0,.030,.030);q.push(cor(c,0xb58a4c));}
  const braco=solto('CASA_Braco_Seam',nova('CASA_Braco_Seam',{vertexColors:true,metalness:.65,roughness:.3}),juntar(q),true);braco.position.set(x+.125,y+.115,z+.165);
  const e={toca:false,v:0,giro:0};
  dinamicos.push(dt=>{
   if(e.toca&&!explorando()){e.toca=false;som.desligar();}
   const alvo=e.toca?1:0,mexe=Math.abs(alvo-e.v)>1e-3;e.v=mexe?e.v+(alvo-e.v)*Math.min(1,dt*2.6):alvo;
   if(mexe){braco.rotation.y=-.17+.44*e.v;braco.rotation.x=-.05*(1-e.v);}
   if(e.v>.02&&!calmo){e.giro=(e.giro+dt*3.49*e.v)%TAU;disco.rotation.y=-e.giro;}
   som.atualizar(dt,.55*Math.max(0,1-perto(x,z,.06)/17)**1.4);return mexe;});
  braco.rotation.set(-.05,-.17,0);
  interacoes.push({id:'vitrola',grupo:'vitrola',approach:V(6.05,.07,-11.05),triggerRadius:.8,texto:()=>e.toca?'E · desligar a vitrola':'E · ligar a vitrola',acao:()=>e.toca?'Desligar vitrola':'Ligar vitrola',ativar:({aviso})=>{e.toca=!e.toca;if(e.toca){if(!som.ligar()){e.toca=false;return aviso({titulo:'Vitrola',sub:'Som indisponível',texto:'Este navegador não permite tocar áudio por aqui.'});}aviso({titulo:'Lado A',sub:'Vitrola · som ligado',texto:'Uma trilha tocada ao vivo pela própria casa. O volume baixa conforme você se afasta.'});}else som.desligar();}});
 }

 // ---- Cafeteira -----------------------------------------------------------
 {const x=2.36,y=.972,z=-4.42;B.em('cafe');
  B.cx(preto,x-.17,y,z-.14,x+.17,y+.035,z+.14,{r:.012});B.cx(preto,x-.17,y+.03,z-.14,x-.02,y+.36,z+.14,{r:.018,seg:3});B.cx(preto,x-.17,y+.25,z-.14,x+.13,y+.36,z+.14,{r:.018,seg:3});
  B.cx(cromo,x+.012,y+.035,z-.105,x+.155,y+.041,z+.105);B.cil(cromo,x+.075,y+.212,z,y+.252,.030,.034,24);B.barra(preto,V(x+.09,y+.226,z),V(x+.225,y+.212,z),.011,10);B.cx(latao,x+.128,y+.30,z-.05,x+.133,y+.306,z+.05);B.cil(latao,x+.05,y+.36,z-.08,y+.372,.012,.012,14);
  const xicara=(a,b,c)=>{B.torno(ceramica,a,b,c,[[0,0],[.050,.002],[.056,.007],[.02,.006]],28);B.torno(ceramica,a,b+.006,c,[[0,0],[.020,.0],[.030,.018],[.034,.046],[.031,.046],[.027,.018],[0,.006]],28);const g=new THREE.TorusGeometry(.014,.0038,8,16);B.geo(ceramica,g,{p:V(a,b+.032,c+.042),r:[0,PI/2,0]});};
  xicara(x+.075,y+.041,z);xicara(x-.03,y,z+.25);xicara(x+.10,y,z+.27);
  const cafe=nova('CASA_Cafe_Stem',{color:0x2a130a,roughness:.22});
  const g1=new THREE.CylinderGeometry(.0034,.0028,1,8);g1.translate(0,-.5,0);const fio=solto('CASA_CafeFio',cafe,g1,true);fio.position.set(x+.075,y+.213,z);fio.visible=false;
  const g2=new THREE.CircleGeometry(.030,24);g2.rotateX(-PI/2);const nivel=solto('CASA_CafeNivel',cafe,g2,true);nivel.position.set(x+.075,y+.055,z);nivel.visible=false;
  const fumo=vapor();fumo.position.set(x+.075,y+.092,z);grupo.add(fumo);
  const e={t:0,ativo:false};
  dinamicos.push(dt=>{if(!e.ativo)return false;if(!explorando()){e.ativo=false;fio.visible=nivel.visible=fumo.visible=false;return true;}
   e.t+=dt;const k=Math.min(1,e.t/4.2);fio.visible=e.t>.25&&e.t<4.4;fio.scale.y=Math.max(.01,Math.min(.155,(e.t-.25)*.6)-.028*k);nivel.visible=k>.06;nivel.position.y=y+.055+.031*k;const r=.70+.36*k;nivel.scale.set(r,1,r);
   fumo.visible=!calmo&&e.t>1&&e.t<34;fumo.userData.forca.value=Math.min(1,(e.t-1)/2.5)*Math.min(1,Math.max(0,(34-e.t)/6));if(e.t>34)e.ativo=false;return e.t<4.5;});
  interacoes.push({id:'cafe',grupo:'cafe',approach:V(3.5,.07,-4.42),triggerRadius:.85,texto:()=>e.ativo&&e.t<4.4?'Passando o café…':'E · passar um café',acao:()=>'Passar café',ativar:({aviso})=>{if(e.ativo&&e.t<4.4)return;e.ativo=true;e.t=0;aviso({titulo:'Café da casa',sub:'Saindo agora',texto:'Toda boa ideia começa com uma conversa e uma xícara. Fique à vontade.'});}});
 }

 // ---- Luneta --------------------------------------------------------------
 {const x=-.78,y=4.206,z=-6.2,YAW=PI/2+.12,ELEV=.60;B.em('luneta');
  const topo=V(x,y+1.18,z);for(let i=0;i<3;i++){const a=i/3*TAU+.5;B.barra(madeira,V(x+Math.cos(a)*.38,y,z+Math.sin(a)*.38),topo.clone().add(V(Math.cos(a)*.03,0,Math.sin(a)*.03)),.016,10);B.barra(latao,V(x,y+.52,z),V(x+Math.cos(a)*.213,y+.52,z+Math.sin(a)*.213),.006,8);}
  B.cil(latao,x,y+1.14,z,y+1.25,.045,.032,20);
  const d=V(0,0,-1).applyEuler(new THREE.Euler(ELEV,YAW,0,'YXZ')),c=V(x,y+1.32,z),em=t=>c.clone().addScaledVector(d,t);
  B.barra(ceramica,em(-.30),em(.52),.055,28);B.barra(latao,em(.50),em(.60),.064,28);B.barra(latao,em(-.33),em(-.29),.058,28);B.barra(preto,em(-.45),em(-.32),.026,20);B.barra(latao,em(-.50),em(-.44),.033,20);B.barra(latao,em(-.10).add(V(0,.085,0)),em(.16).add(V(0,.085,0)),.013,12);B.barra(preto,em(.595),em(.603),.057,28);
  const ceu=criarHercules(YAW,ELEV);grupo.add(ceu);
  const e={alvo:0,v:0,fov:53,antes:null,desligar:false},luneta=document.getElementById('casaLuneta');
  function sair(){if(!e.alvo)return;e.alvo=0;if(luneta)luneta.hidden=true;const a=e.antes;if(a){if(!a.noite&&explorando())api.visita?.()?.anoitecer(false);if(a.vista&&explorando())api.definirVista?.(a.vista);}}
  dinamicos.push(dt=>{
   if(e.alvo&&(!explorando()||api.andando?.()||perto(.12,z,y)>1.5))sair();
   if(!e.alvo&&!e.v)return false;const cam=api.camera;e.v=calmo||!explorando()?e.alvo:e.alvo>e.v?Math.min(1,e.v+dt/1.8):Math.max(0,e.v-dt/.7);const k=e.v*e.v*(3-2*e.v);
   if(e.alvo&&e.v<1&&!api.arrastando?.())api.olhar?.(YAW,-ELEV,Math.min(1,calmo?1:dt*3.4));
   cam.fov=THREE.MathUtils.lerp(e.fov,27,k);cam.updateProjectionMatrix();ceu.visible=e.v>0;ceu.position.copy(cam.position).addScaledVector(ceu.userData.dir,ceu.userData.R);ceu.userData.pintar(k*uniforms.casaNoite.value,innerHeight);
   return true;});
  interacoes.push({id:'luneta',grupo:'luneta',approach:V(.12,4.207,z),triggerRadius:.8,texto:()=>e.alvo?'E · deixar a luneta':'E · olhar pela luneta',acao:()=>e.alvo?'Deixar luneta':'Usar luneta',ativar:({aviso})=>{if(e.alvo)return sair();const vis=api.visita?.();if(!e.v)e.fov=api.camera.fov;e.antes={noite:vis?.noite>.5,vista:api.primeiraPessoa()?null:'third'};e.alvo=1;api.definirVista?.('first');vis?.anoitecer(true);if(luneta)luneta.hidden=false;aviso({titulo:'Hércules',sub:'Constelação boreal · luneta do terraço',texto:'O herói dos doze trabalhos, desenhado com as posições reais das suas estrelas. A jornada desta casa também tem doze partes.'});}});
 }

 // ---- Selos da jornada ----------------------------------------------------
 const achados=new Set();
 {const moeda=[];const c=new THREE.CylinderGeometry(.105,.105,.016,40);c.rotateX(PI/2);moeda.push(cor(c,0xd59a1c));const aro=new THREE.TorusGeometry(.108,.011,10,48);moeda.push(cor(aro,0xffe27a));
  // Doze marcas e uma seta de retorno dos dois lados da moeda.
  for(const s of[1,-1]){for(let i=0;i<12;i++){const a=i/12*TAU,g=new THREE.CircleGeometry(i%3?.008:.013,10);if(s<0)g.rotateY(PI);g.translate(Math.cos(a)*.084,Math.sin(a)*.084,s*.0088);moeda.push(cor(g,0x132348));}
   const r=new THREE.RingGeometry(.032,.050,36,1,.6,TAU-1.2);if(s<0)r.rotateY(PI);r.translate(0,0,s*.0088);moeda.push(cor(r,0x132348));const t=new THREE.CircleGeometry(.024,3);if(s<0)t.rotateY(PI);t.rotateZ(s*.95);t.translate(Math.cos(.55)*.044*s,Math.sin(.55)*.044,s*.0089);moeda.push(cor(t,0x132348));}
  const m=new THREE.MeshStandardMaterial({name:'CASA_Selo_Stem',vertexColors:true,metalness:.45,roughness:.3,emissive:0xffb52e,emissiveIntensity:.30});
  // O giro acontece no shader: nada a recalcular por quadro.
  m.onBeforeCompile=s=>{s.uniforms.casaTempo=uniforms.casaTempo;s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','totalEmissiveRadiance*=vColor.rgb*1.9;');s.vertexShader='uniform float casaTempo;\nmat2 casaGiro(){float a=casaTempo*1.1+float(gl_InstanceID)*.7;return mat2(cos(a),-sin(a),sin(a),cos(a));}\n'+s.vertexShader.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nobjectNormal.xz=casaGiro()*objectNormal.xz;').replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.xz=casaGiro()*transformed.xz;transformed.y+=.035*sin(casaTempo*1.6+float(gl_InstanceID)*1.3);');};
  const selos=new THREE.InstancedMesh(juntar(moeda),m,12);selos.name='CASA_Selos';selos.userData.semSombra=true;selos.castShadow=false;selos.frustumCulled=false;selos.visible=false;grupo.add(selos);
  const M4=new THREE.Matrix4(),esc=ESTAGIOS.map(e=>e.p?1:0),pinta=i=>{const p=ESTAGIOS[i].p||[0,-50,0],s=Math.max(1e-4,esc[i]);selos.setMatrixAt(i,M4.compose(V(p[0],p[1]+SELO_ALTURA+(1-s)*.55,p[2]),new THREE.Quaternion(),V(s,s,s)));selos.instanceMatrix.needsUpdate=true;};ESTAGIOS.forEach((_,i)=>pinta(i));

  // O anel do terraço acende uma esfera por estágio e gira quando a volta se completa.
  const luzes=new THREE.InstancedMesh(new THREE.SphereGeometry(1,16,12),new THREE.MeshBasicMaterial({name:'CASA_AnelLuz_LED',color:0xffd457,toneMapped:false}),12);luzes.name='CASA_AnelLuz';luzes.userData.semSombra=true;luzes.castShadow=false;luzes.visible=false;luzes.frustumCulled=false;anel.grupo.add(luzes);
  const acesa=new Float32Array(12),acende=i=>{const p=anel.esferas[i],s=Math.max(1e-4,acesa[i]*.056);luzes.setMatrixAt(i,M4.compose(p,new THREE.Quaternion(),V(s,s,s)));luzes.instanceMatrix.needsUpdate=true;};for(let i=0;i<12;i++)acende(i);
  let festa=0,giro=0,mostrou=false;
  const pista=()=>{const i=ESTAGIOS.findIndex((_,k)=>!achados.has(k));return i<0?'O anel do terraço está girando':ESTAGIOS[i].d;};
  const placar=()=>api.visita?.()?.jornada?.(achados.size,12,pista());
  function colher(i,avisar=true){if(achados.has(i))return;achados.add(i);luzes.visible=true;som.sino(achados.size-1);placar();const e=ESTAGIOS[i],v=api.visita?.();
   if(achados.size===12){festa=1;v?.aviso({titulo:'A jornada está completa',sub:'Doze de doze selos',texto:'O anel do terraço sul agora gira aceso. Você saiu, atravessou e voltou: a história é sua.'});}
   else if(avisar)v?.aviso({titulo:e.t,sub:`Jornada do herói · ${i+1}º estágio · ${e.s}`,texto:e.x});}
  dinamicos.push(dt=>{const on=explorando();if(selos.visible!==on)selos.visible=on;if(!on)return false;if(!mostrou){mostrou=true;placar();}
   let mexeu=false;const j=api.jogador;
   ESTAGIOS.forEach((e,i)=>{if(e.p&&!achados.has(i)&&Math.abs(j.y-e.p[1])<.7&&Math.hypot(j.x-e.p[0],j.z-e.p[2])<.95)colher(i);
    if(achados.has(i)){if(esc[i]>0){esc[i]=Math.max(0,esc[i]-dt*2.6);pinta(i);mexeu=true;}if(acesa[i]<1){acesa[i]=Math.min(1,acesa[i]+dt*1.4);acende(i);}}});
   if(festa&&!calmo){if(festa===1){festa=2;anel.semSombra();mexeu='sombra';}giro+=dt*.42;anel.grupo.rotation.y=giro;}
   return mexeu;});
  // O segundo estágio é o próprio gesto de abrir um livro.
  for(const it of interacoes.filter(i=>i.grupo==='livro')){const a=it.ativar;it.ativar=c=>{a(c);colher(1,false);};}
  const fogos=vagalumes(sorteio);grupo.add(fogos);dinamicos.push(()=>{fogos.visible=!calmo&&uniforms.casaNoite.value>.01;return false;});
  return{selos,achados,colher,som,pista};
 }
}
