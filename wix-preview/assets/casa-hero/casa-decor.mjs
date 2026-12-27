import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {casaMaterial,materialAgua,uniforms} from './casa-melhorias.mjs?v=20261227-casa-jornada';
import {criarJornada} from './casa-jornada.mjs?v=20261227-casa-jornada';
import {prepararLivro} from './casa-livros.mjs?v=20261227-casa-jornada';

// Mobiliário, paisagismo, obras e portões acrescentados à casa.
// Tudo é gerado por código e agrupado por ambiente e material: cada ambiente
// custa poucas chamadas de desenho e some do quadro quando está fora dele.

const BASE='./melhorias/',V=(x,y,z)=>new THREE.Vector3(x,y,z),PI=Math.PI;
function sorteio(seed){let s=seed>>>0;return()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}

export const OBRAS=[
 {id:'criacao',titulo:'A criação de Adão',autor:'Michelangelo',ano:'c. 1512',texto:'O instante em que duas mãos quase se tocam.',approach:[5.9, 0.07, -16.5]},
 {id:'mona-lisa',arquivo:'arte-mona-lisa',titulo:'Mona Lisa',autor:'Leonardo da Vinci',ano:'c. 1503-1519',texto:'Um sorriso que não explica nada, e por isso ninguém esquece.',c:[-1.72, 1.65, 0.862],w:0.7,h:1.06,dir:'-z',approach:[-1.72, 0.07, -0.35],dentroDaMoldura:true},
 {id:'noite-estrelada',arquivo:'arte-noite-estrelada',titulo:'A noite estrelada',autor:'Vincent van Gogh',ano:'1889',texto:'O céu como ele sentia, não como ele via.',c:[-0.28, 1.72, 0.9],w:1.36,h:1.078,dir:'-z',approach:[-0.28, 0.07, -0.35]},
 {id:'ultima-ceia',arquivo:'arte-ultima-ceia',titulo:'A última ceia',autor:'Leonardo da Vinci',ano:'1495-1498',texto:'Treze pessoas, uma frase, e cada rosto reage de um jeito.',c:[7.12, 1.9, -13.4],w:2.4,h:1.305,dir:'-x',approach:[5.9, 0.07, -13.4]},
 {id:'ronda-noturna',arquivo:'arte-ronda-noturna',titulo:'A ronda noturna',autor:'Rembrandt',ano:'1642',texto:'A luz escolhe quem conta a história.',c:[7.052, 2.03, -10.4],w:1.44,h:1.19,dir:'-x',approach:[5.9, 0.07, -9.7],dentroDaMoldura:true,raio:.8},
 {id:'brinco-perola',arquivo:'arte-brinco-perola',titulo:'Moça com brinco de pérola',autor:'Johannes Vermeer',ano:'c. 1665',texto:'Um olhar por cima do ombro e um único ponto de luz.',c:[7.12, 1.68, 3.0],w:0.98,h:1.16,dir:'-x',approach:[6.25, 0.07, 3.0]},
 {id:'o-grito',arquivo:'arte-o-grito',titulo:'O grito',autor:'Edvard Munch',ano:'1893',texto:'A emoção deforma a paisagem inteira.',c:[7.12, 1.68, 5.6],w:0.92,h:1.18,dir:'-x',approach:[6.25, 0.07, 5.6]},
 {id:'autorretrato',arquivo:'arte-autorretrato',titulo:'Autorretrato com chapéu de palha',autor:'Vincent van Gogh',ano:'1887',texto:'Sem modelo para pagar, ele pintou a si mesmo.',c:[7.12, 1.68, 8.2],w:0.9,h:1.145,dir:'-x',approach:[6.25, 0.07, 8.2]},
 {id:'as-meninas',arquivo:'arte-as-meninas',titulo:'As meninas',autor:'Diego Velázquez',ano:'1656',texto:'Quem está sendo retratado: eles ou você?',c:[7.12, 1.72, 10.8],w:1.15,h:1.325,dir:'-x',approach:[6.25, 0.07, 10.8]},
 {id:'grande-onda',arquivo:'arte-grande-onda',titulo:'A grande onda de Kanagawa',autor:'Katsushika Hokusai',ano:'c. 1830-1832',texto:'O monte Fuji cabe inteiro na curva da onda.',c:[0, 1.86, 5.168],w:1.26,h:0.86,dir:'-z',approach:[-0.9, 0.07, 4.2],dentroDaMoldura:true},
 {id:'sombrinha',arquivo:'arte-sombrinha',titulo:'Mulher com sombrinha',autor:'Claude Monet',ano:'1875',texto:'Vento, luz e alguns segundos de uma tarde.',c:[-1.75, 1.64, 1.105],w:0.95,h:1.183,dir:'+z',approach:[-1.75, 0.07, 2.35]},
 {id:'ponte-japonesa',arquivo:'arte-ninfeias',titulo:'A ponte japonesa',autor:'Claude Monet',ano:'1899',texto:'O jardim que ele plantou para poder pintar.',c:[-1.55, 1.74, 12.105],w:0.88,h:1.104,dir:'-z',approach:[-1.55, 0.07, 10.95]},
 {id:'grande-jatte',arquivo:'arte-grande-jatte',titulo:'Uma tarde de domingo na Grande Jatte',autor:'Georges Seurat',ano:'1884-1886',texto:'Milhares de pontos que só viram parque de longe.',c:[0, 1.86, 18.238],w:1.26,h:0.86,dir:'-z',approach:[-0.6, 0.07, 17.2],dentroDaMoldura:true},
 {id:'o-beijo',arquivo:'arte-o-beijo',titulo:'O beijo',autor:'Gustav Klimt',ano:'1907-1908',texto:'Dois corpos, um só manto de ouro.',c:[-1.4, 1.7, 12.295],w:1.2,h:1.204,dir:'+z',approach:[-1.4, 0.07, 13.55]},
 {id:'viajante',arquivo:'arte-viajante',titulo:'O viajante sobre o mar de névoa',autor:'Caspar David Friedrich',ano:'c. 1818',texto:'O herói diante do desconhecido.',c:[12.25, 5.85, -2.825],w:1.12,h:1.4,dir:'-z',approach:[12.25, 4.207, -4.1]},
 {id:'venus',arquivo:'arte-venus',titulo:'O nascimento de Vênus',autor:'Sandro Botticelli',ano:'c. 1485',texto:'Uma chegada desenhada para nunca mais ser esquecida.',c:[10.6, 5.8, -2.575],w:2.0,h:1.255,dir:'+z',approach:[10.6, 4.207, -1.2]},
 {id:'impressao',arquivo:'arte-impressao',titulo:'Impressão, nascer do sol',autor:'Claude Monet',ano:'1872',texto:'O quadro que deu nome ao Impressionismo.',c:[10.6, 5.8, 2.175],w:1.8,h:1.4,dir:'-z',approach:[10.6, 4.207, 0.9]},
 {id:'composicao-vii',arquivo:'arte-composicao-vii',titulo:'Composição VII',autor:'Wassily Kandinsky',ano:'1913',texto:'Música que virou cor.',c:[11.0, 5.9, 2.425],w:2.8,h:1.84,dir:'+z',approach:[11.0, 4.207, 3.9]}
];

class Lote{
 constructor(raiz){this.raiz=raiz;this.grupos=new Map();this.zona='geral';}
 em(zona){this.zona=zona;return this;}
 geo(mat,g,{p,r,s,uv=1,veio='y',cor}={}){
  g=g.index?g.toNonIndexed():g;
  if(p||r||s)g.applyMatrix4(new THREE.Matrix4().compose(p||V(0,0,0),new THREE.Quaternion().setFromEuler(new THREE.Euler(...(r||[0,0,0]))),s||V(1,1,1)));
  const pos=g.attributes.position,n=g.attributes.normal;
  if(uv){const a=new Float32Array(pos.count*2);for(let i=0;i<pos.count;i++){const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),nx=Math.abs(n.getX(i)),ny=Math.abs(n.getY(i)),nz=Math.abs(n.getZ(i));
   let q=ny>=nx&&ny>=nz?[x,z,'x','z']:nx>=nz?[z,y,'z','y']:[x,y,'x','y'];const deitado=q[2]===veio;a[i*2]=(deitado?q[1]:q[0])/uv;a[i*2+1]=(deitado?q[0]:q[1])/uv;}
   g.setAttribute('uv',new THREE.BufferAttribute(a,2));}
  for(const k of Object.keys(g.attributes))if(!['position','normal','uv','color'].includes(k))g.deleteAttribute(k);
  if(mat.vertexColors){if(!g.attributes.color||cor){const c=new THREE.Color(cor||0xffffff),a=new Float32Array(pos.count*3);for(let i=0;i<pos.count;i++)c.toArray(a,i*3);g.setAttribute('color',new THREE.BufferAttribute(a,3));}}else g.deleteAttribute('color');
  g.morphAttributes={};
  const k=this.zona+'|'+mat.uuid;let e=this.grupos.get(k);if(!e)this.grupos.set(k,e={mat,zona:this.zona,l:[]});e.l.push(g);return g;
 }
 // Caixa por cantos opostos; r arredonda as quinas (estofados, tampos).
 cx(mat,x0,y0,z0,x1,y1,z1,o={}){const w=x1-x0,h=y1-y0,d=z1-z0,r=o.r?Math.min(o.r,w/2.01,h/2.01,d/2.01):0;
  const g=r?new RoundedBoxGeometry(w,h,d,o.seg||2,r):new THREE.BoxGeometry(w,h,d);const c=V((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);
  if(o.giro){g.rotateY(o.giro);}g.translate(c.x,c.y,c.z);return this.geo(mat,g,{uv:o.uv,veio:o.veio,cor:o.cor});}
 cil(mat,x,y0,z,y1,r0,r1=r0,seg=20,o={}){const g=new THREE.CylinderGeometry(r1,r0,y1-y0,seg);g.translate(x,(y0+y1)/2,z);return this.geo(mat,g,o);}
 barra(mat,a,b,r=.012,seg=8){const d=b.clone().sub(a),g=new THREE.CylinderGeometry(r,r,d.length(),seg);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()));g.translate((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2);return this.geo(mat,g);}
 torno(mat,x,y,z,perfil,seg=24,o={}){const g=new THREE.LatheGeometry(perfil.map(p=>new THREE.Vector2(p[0],p[1])),seg);g.translate(x,y,z);return this.geo(mat,g,o);}
 fechar(){
  let n=0;for(const {mat,zona,l}of this.grupos.values()){const g=mergeGeometries(l,false);if(!g)throw new Error('Lote inválido: '+zona+' '+mat.name);g.computeBoundingSphere();
   const m=new THREE.Mesh(g,mat);m.name='CASA_'+zona+'_'+(mat.name||'mat');m.castShadow=!mat.transparent;m.receiveShadow=true;m.userData.semSombra=!!mat.userData.semSombra;this.raiz.add(m);n++;}
  this.grupos.clear();return n;
 }
}

// Copia para o espaço do mundo os triângulos de uma peça já existente na casa.
function extrair(raiz,filtro,caixa,origem){
 const saida=new Map(),p=V(),q=V();
 raiz.traverse(o=>{if(!o.isMesh||Array.isArray(o.material)||!filtro(o))return;const g=o.geometry;if(!g.boundingBox)g.computeBoundingBox();if(!g.boundingBox.clone().applyMatrix4(o.matrixWorld).intersectsBox(caixa))return;
  const pos=g.attributes.position,nor=g.attributes.normal,uv=g.attributes.uv,ix=g.index,n=ix?ix.count:pos.count,nm=new THREE.Matrix3().getNormalMatrix(o.matrixWorld);let e=saida.get(o.material);
  for(let i=0;i<n;i+=3){const t=[0,1,2].map(k=>ix?ix.getX(i+k):i+k);p.set(0,0,0);for(const k of t)p.add(q.fromBufferAttribute(pos,k));p.multiplyScalar(1/3).applyMatrix4(o.matrixWorld);if(!caixa.containsPoint(p))continue;
   if(!e)saida.set(o.material,e={p:[],n:[],u:[]});
   for(const k of t){q.fromBufferAttribute(pos,k).applyMatrix4(o.matrixWorld).sub(origem);e.p.push(q.x,q.y,q.z);q.fromBufferAttribute(nor,k).applyMatrix3(nm).normalize();e.n.push(q.x,q.y,q.z);e.u.push(uv?uv.getX(k):0,uv?uv.getY(k):0);}}
 });
 return[...saida].map(([mat,e])=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(e.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(e.n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(e.u,2));return{mat,g};});
}
function instanciar(raiz,nome,pecas,lugares){
 const m=new THREE.Matrix4();for(const {mat,g}of pecas){const i=new THREE.InstancedMesh(g,mat,lugares.length);lugares.forEach((l,k)=>{const s=l[4]||1;i.setMatrixAt(k,m.compose(V(l[0],l[1],l[2]),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,l[3]||0,0)),Array.isArray(s)?V(...s):V(s,s,s)));});
  i.name='CASA_'+nome+'_'+mat.name;i.castShadow=i.receiveShadow=true;i.computeBoundingSphere();i.computeBoundingBox();raiz.add(i);}
}
function recortar(raiz,nome,caixa){
 const p=V(),q=V();raiz.traverse(o=>{if(!o.isMesh||!nome.test(o.name))return;const g=o.geometry,pos=g.attributes.position,ix=g.index,n=ix?ix.count:pos.count,fica=[];
  for(let i=0;i<n;i+=3){const t=[0,1,2].map(k=>ix?ix.getX(i+k):i+k);p.set(0,0,0);for(const k of t)p.add(q.fromBufferAttribute(pos,k));p.multiplyScalar(1/3).applyMatrix4(o.matrixWorld);if(!caixa.containsPoint(p))fica.push(...t);}
  if(fica.length<n){const novo=new THREE.BufferGeometry();for(const[k,a]of Object.entries(g.attributes))novo.setAttribute(k,a);novo.setIndex(fica);novo.boundingBox=g.boundingBox;novo.boundingSphere=g.boundingSphere;o.geometry=novo;}});
}

// ---- Plantas procedurais -------------------------------------------------
function fitas(lista){const p=[],c=[],n=[];for(const {pts,larg,lado,c0,c1}of lista){const a=new THREE.Color(c0),b=new THREE.Color(c1),L=pts.length-1;
  for(let i=0;i<L;i++){const w0=larg(i/L),w1=larg((i+1)/L),A=pts[i],B=pts[i+1],t=B.clone().sub(A).normalize(),nn=lado.clone().cross(t).normalize();if(nn.y<0)nn.negate();
   const v=[A.clone().addScaledVector(lado,-w0),A.clone().addScaledVector(lado,w0),B.clone().addScaledVector(lado,-w1),B.clone().addScaledVector(lado,w1)],f=w1<1e-4?[0,1,3]:[0,1,3,0,3,2];
   for(const k of f){p.push(...v[k].toArray());n.push(nn.x,nn.y+.35,nn.z);const u=(k<2?i:i+1)/L,m=a.clone().lerp(b,u);c.push(m.r,m.g,m.b);}}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(p.length/3*2),2));g.normalizeNormals();return g;}
function capim(seed,{n=46,alt=.62,c0=0x3c4a22,c1=0xb9ad72}={}){const R=sorteio(seed),l=[];for(let i=0;i<n;i++){const a=R()*PI*2,r=.02+R()*.09,h=alt*(.6+R()*.5),q=.10+R()*.34,d=V(Math.cos(a),0,Math.sin(a));l.push({pts:[0,.4,.75,1].map(t=>V(d.x*(r+q*t*t),h*(t-.16*t*t*t),d.z*(r+q*t*t))),larg:t=>.0065*(1-t),lado:V(-d.z,0,d.x),c0,c1});}return fitas(l);}
function lavanda(seed){const R=sorteio(seed),l=[];for(let i=0;i<44;i++){const a=R()*PI*2,r=R()*.10,h=.30+R()*.18,q=.05+R()*.17,d=V(Math.cos(a),0,Math.sin(a)),P=t=>V(d.x*(r+q*t),h*t,d.z*(r+q*t)),lado=V(-d.z,0,d.x);l.push({pts:[P(0),P(.68)],larg:()=>.004,lado,c0:0x5b6a48,c1:0x7f8c66});const f=[P(.66),P(.84),P(1)];l.push({pts:f,larg:t=>.015*(1-t*.8),lado,c0:0x6a55a0,c1:0x9c86cf},{pts:f,larg:t=>.015*(1-t*.8),lado:d,c0:0x5b4792,c1:0x8c77c4});}return fitas(l);}
function agave(seed){const R=sorteio(seed),l=[];for(let k=0;k<3;k++)for(let i=0;i<11;i++){const a=(i+k*.5)/11*PI*2+R()*.12,e=.35+k*.38,h=.42+.1*k,d=V(Math.cos(a),0,Math.sin(a)),P=t=>V(d.x*Math.cos(e)*h*t,Math.sin(e)*h*t+.05*Math.sin(t*PI),d.z*Math.cos(e)*h*t);l.push({pts:[0,.3,.7,1].map(P),larg:t=>.045*Math.sin(Math.min(1,t*1.6+.35)*PI*.5)*(1-t*t),lado:V(-d.z,0,d.x),c0:0x5f7a6b,c1:0xa9bda0});}return fitas(l);}
function copa(seed,raio,n){const R=sorteio(seed),p=[],c=[],nn=[],tons=[0x5c6b3a,0x74814d,0x8f9a68,0x4b5930].map(x=>new THREE.Color(x));
 for(let i=0;i<n;i++){const a=R()*PI*2,b=Math.acos(2*R()-1),r=raio*Math.cbrt(.25+.75*R())*(1+.18*Math.sin(a*3+b*2)),o=V(Math.sin(b)*Math.cos(a)*r,Math.cos(b)*r*.72,Math.sin(b)*Math.sin(a)*r),d=V(R()-.5,R()-.35,R()-.5).normalize(),s=d.clone().cross(V(R()-.5,R(),R()-.5)).normalize(),L=.075+R()*.05,W=.014+R()*.006,k=tons[i&3],f=o.clone().normalize().lerp(V(0,1,0),.35).normalize();
  const A=o,B=o.clone().addScaledVector(d,L*.5).addScaledVector(s,W),C=o.clone().addScaledVector(d,L),D=o.clone().addScaledVector(d,L*.5).addScaledVector(s,-W);for(const v of[A,B,C,A,C,D]){p.push(v.x,v.y,v.z);nn.push(f.x,f.y,f.z);const u=.55+.55*(o.length()/raio);c.push(k.r*u,k.g*u,k.b*u);}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nn,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(p.length/3*2),2));return g;}
function tubo(pontos,r0,r1,seg=8,rad=7){const c=new THREE.CatmullRomCurve3(pontos),g=new THREE.TubeGeometry(c,seg,1,rad),p=g.attributes.position,q=V();for(let i=0;i<=seg;i++){c.getPointAt(i/seg,q);const r=r0+(r1-r0)*i/seg;for(let j=0;j<=rad;j++){const k=i*(rad+1)+j;p.setXYZ(k,q.x+(p.getX(k)-q.x)*r,q.y+(p.getY(k)-q.y)*r,q.z+(p.getZ(k)-q.z)*r);}}return g;}

export async function criarDecor({raiz,gltf,sol,api={}}){
 const grupo=new THREE.Group();grupo.name='CASA_Melhorias';
 raiz.updateMatrixWorld(true);
 const originais=new Map();raiz.traverse(o=>{if(o.isMesh)for(const m of[].concat(o.material))if(!originais.has(m.name)||originais.get(m.name).vertexColors)originais.set(m.name,m);});
 const M=n=>{const m=originais.get(n);if(!m)throw new Error('Material ausente: '+n);return m;};
 const tex=new THREE.TextureLoader(),nova=(nome,o,tipo)=>casaMaterial(Object.assign(new THREE.MeshStandardMaterial(o),{name:nome}),tipo);
 const [piso,pisoN,...artes]=await Promise.all([tex.loadAsync(BASE+'piso-madeira.webp'),tex.loadAsync(BASE+'piso-madeira-n.webp'),...OBRAS.map(o=>o.arquivo?tex.loadAsync(BASE+o.arquivo+'.webp'):null)]);
 for(const t of[piso,pisoN]){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;}piso.colorSpace=THREE.SRGBColorSpace;
 const madeira=M('MAT_Wood_Freijo'),linho=M('R28_Fabric_Linen'),boucle=M('R28_Boucle_Living'),pedra=M('MAT_Limestone_Slab'),escura=M('MAT_Dark_Stone'),bronze=M('MAT_Anodized_Bronze'),preto=M('MAT_BlackMetal'),cromo=M('MAT_Chrome'),led=M('MAT_LED_Warm'),ceramica=M('MAT_Ceramic_Ivory'),areia=M('R25_Ceramic_Sand'),terra=M('MAT_Soil'),oliva=M('R28_Textile_Olive'),terracota=M('R28_Textile_Terracotta'),carvao=M('R28_Textile_Charcoal'),tapete=M('R28_Rug'),cortina=M('R26_Curtain_Linen'),concreto=M('R28_Concrete_Warm'),reboco=M('R28_Plaster_Warm'),casca=M('R28_Bark');
 const laminado=nova('CASA_PisoLaminado',{map:piso,normalMap:pisoN,normalScale:new THREE.Vector2(.35,.35),roughness:.40,color:0xd8e0dc});
 const deck=nova('CASA_Deck',{map:piso,normalMap:pisoN,normalScale:new THREE.Vector2(.6,.6),roughness:.68,color:0xa9967d});
 const latao=nova('CASA_Latao',{color:0xb58a4c,metalness:1,roughness:.32});
 const toalha=nova('CASA_Toalha',{color:0xf1ece2,roughness:1});
 const epoxi=nova('CASA_PisoGaragem',{color:0x35373a,roughness:.30,metalness:.0});
 const seixo=nova('CASA_Seixo_Stem',{color:0xd8d0c2,roughness:.8});
 const cores=nova('CASA_Lombadas_Book',{vertexColors:true,roughness:.75});
 const folha=nova('CASA_Leaf_Jardim',{vertexColors:true,roughness:.8,side:THREE.DoubleSide},'folha');
 const cera=nova('CASA_Vela_Stem',{color:0xfff1d8,emissive:0xff9a45,emissiveIntensity:.35,roughness:.6});
 const agua=materialAgua(.32,'CASA_Water_Espelho');
 const B=new Lote(grupo),lugar={planta:[],capim:[],lavanda:[],agave:[],pedra:[]};
 const interacoes=[],dinamicos=[],assentos=[];

 // Livro antigo da mesa sai para dar lugar aos dois livros da marca.
 recortar(raiz,/LivingBook/,new THREE.Box3(V(-.6,.3,-17),V(1.1,.7,-15.3)));

 // ---- Pisos laminados -----------------------------------------------------
 const chao=(mat,x0,z0,x1,z1,y,ux,uz,zona)=>{const g=new THREE.PlaneGeometry(x1-x0,z1-z0);g.rotateX(-PI/2);g.translate((x0+x1)/2,y,(z0+z1)/2);const p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,(ux<0?p.getZ(i):p.getX(i))/Math.abs(ux),(ux<0?p.getX(i):p.getZ(i))/uz);B.em(zona).geo(mat,g,{uv:0});};
 chao(laminado,-3.46,1.08,7.14,7.94,.063,1.5,3,'piso1');chao(laminado,5.29,7.94,7.14,12.27,.063,1.5,3,'piso2');chao(laminado,-3.46,12.27,7.14,22.78,.063,1.5,3,'piso2');
 chao(laminado,5.36,-11.36,13.78,-2.80,4.2055,-1.5,3,'escritorio');
 // Fresta de luz no topo da parede entre escada e suíte.
 B.em('suite1').cx(reboco,-3.45,3.592,1.00,7.14,3.66,1.45);

 // ---- Obras ---------------------------------------------------------------
 OBRAS.forEach((o,i)=>{
  if(o.arquivo){const t=artes[i];t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;const A=t.image.width/t.image.height,F=o.w/o.h;if(A>F){t.repeat.set(F/A,1);t.offset.set((1-F/A)/2,0);}else{t.repeat.set(1,A/F);t.offset.set(0,(1-A/F)/2);}
   const m=nova('CASA_Obra_'+o.id,{map:t,roughness:.62,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.05}),g=new THREE.PlaneGeometry(o.w,o.h),ry={'-z':PI,'+z':0,'-x':-PI/2,'+x':PI/2}[o.dir];g.rotateY(ry);
   const s=new THREE.Vector3(Math.sin(ry),0,Math.cos(ry)),lado=V(Math.cos(ry),0,-Math.sin(ry)),c=V(...o.c);g.translate(c.x+s.x*.006,c.y,c.z+s.z*.006);const tela=new THREE.Mesh(g,m);tela.name='CASA_Obra_'+o.id;tela.receiveShadow=true;grupo.add(tela);
   B.em('obra-'+o.id);const caixa=(mat,u0,u1,v0,v1,d0,d1)=>{const a=c.clone().addScaledVector(lado,u0).addScaledVector(s,d0),b=c.clone().addScaledVector(lado,u1).addScaledVector(s,d1);B.cx(mat,Math.min(a.x,b.x),c.y+v0,Math.min(a.z,b.z),Math.max(a.x,b.x),c.y+v1,Math.max(a.z,b.z));};
   const w=o.w/2,h=o.h/2;
   if(o.dentroDaMoldura)caixa(madeira,-w,w,-h,h,-.045,.004);
   else{const e=.035;caixa(latao,-w-e,w+e,h,h+e,-.03,.03);caixa(latao,-w-e,w+e,-h-e,-h,-.03,.03);caixa(latao,-w-e,-w,-h,h,-.03,.03);caixa(latao,w,w+e,-h,h,-.03,.03);caixa(madeira,-w,w,-h,h,-.03,.004);
    // Arandela de quadro.
    caixa(latao,-.22,.22,h+.10,h+.125,.10,.125);caixa(led,-.2,.2,h+.094,h+.1,.103,.122);caixa(latao,-.01,.01,h+.03,h+.12,-.03,.11);}
  }
  interacoes.push({id:'obra-'+o.id,grupo:'obra',approach:V(...o.approach),triggerRadius:o.raio||1.05,texto:()=>'E · conhecer a obra',acao:()=>'Ver obra',ativar:({aviso})=>aviso({titulo:o.titulo,sub:o.autor+' · '+o.ano,texto:o.texto})});
 });

 // ---- Suíte 1 -------------------------------------------------------------
 B.em('suite1');
 const comoda=(x0,z0,x1,z1,y,frente)=>{B.cx(madeira,x0,y+.10,z0,x1,y+.68,z1,{veio:'x'});B.cx(pedra,x0-.02,y+.68,z0,x1+.02,y+.71,z1+(frente>0?.02:0),{r:.008});const zf=frente>0?z1:z0,n=Math.round((x1-x0)/.55);for(let i=0;i<n;i++){const a=x0+(x1-x0)*i/n+.012,b=x0+(x1-x0)*(i+1)/n-.012;for(const v of[.13,.41])B.cx(madeira,a,y+v,zf-.004,b,y+v+.25,zf+.016,{veio:'x',r:.004});B.cx(latao,(a+b)/2-.07,y+.50,zf+.016,(a+b)/2+.07,y+.512,zf+.03);B.cx(latao,(a+b)/2-.07,y+.25,zf+.016,(a+b)/2+.07,y+.262,zf+.03);}for(const x of[x0+.06,x1-.09])for(const z of[z0+.05,z1-.08])B.cx(bronze,x,y,z,x+.03,y+.1,z+.03);};
 const vaso=(x,y,z,s=1,mat=areia)=>B.torno(mat,x,y,z,[[0,0],[.06,0],[.10,.06],[.115,.13],[.09,.21],[.045,.26],[.04,.30],[.052,.325],[.046,.325],[.034,.30],[.034,.2]].map(a=>[a[0]*s,a[1]*s]));
 const banco=(x0,z0,x1,z1,y,tec=boucle)=>{B.cx(tec,x0,y+.30,z0,x1,y+.46,z1,{r:.06,seg:3});B.cx(madeira,x0+.04,y+.25,z0+.04,x1-.04,y+.30,z1-.04,{veio:'z'});for(const x of[x0+.05,x1-.09])for(const z of[z0+.08,z1-.12])B.cx(madeira,x,y,z,x+.04,y+.26,z+.04);};
 const vela=(x,y,z,h=.09,r=.03)=>{B.cil(cera,x,y,z,y+h,r,r,14);};
 comoda(-2.65,1.09,-.85,1.52,.06,1);vaso(-2.35,.77,1.30,1);vela(-1.12,.77,1.30,.10);vela(-1.0,.77,1.36,.06);
 B.cx(tapete,.35,.064,1.75,3.55,.078,4.55,{r:.006});banco(.72,2.35,1.14,3.85,.075);B.cx(oliva,.70,.46,2.55,1.16,.555,2.95,{r:.02});
 // Cabeceira iluminada
 B.cx(led,3.60,1.34,2.15,3.615,1.352,4.05);
 lugar.planta.push([-2.95,.06,4.65,.9,.92]);
 // ---- Banheiro 1 ----------------------------------------------------------
 B.em('banho1');
 const banqueta=(x,y,z,h=.44,r=.17)=>{B.cil(madeira,x,y+h-.04,z,y+h,r,r,24);for(let i=0;i<3;i++){const a=i*PI*2/3+.4;B.barra(madeira,V(x+Math.cos(a)*r*.7,y+h-.03,z+Math.sin(a)*r*.7),V(x+Math.cos(a)*r*.95,y,z+Math.sin(a)*r*.95),.016);}};
 const rolo=(x,y,z,eixo='x',c=.34,r=.055)=>{const g=new THREE.CylinderGeometry(r,r,c,18);g.rotateZ(eixo==='x'?PI/2:0);if(eixo==='z')g.rotateX(PI/2);g.translate(x,y+r,z);B.geo(toalha,g);};
 banqueta(-1.55,.06,11.65);for(const [dx,dy]of[[-.06,0],[.06,0],[0,.095]])rolo(-1.55+dx,.50+dy,11.65,'z',.30);
 B.cx(tapete,3.0,.06,9.7,3.75,.076,11.0,{r:.006});
 B.barra(cromo,V(2.2,1.25,12.10),V(3.0,1.25,12.10),.010);B.cx(toalha,2.28,.70,12.075,2.62,1.262,12.125,{r:.018});B.cx(toalha,2.66,.82,12.08,2.92,1.262,12.12,{r:.016});
 lugar.planta.push([-2.9,.06,11.55,2.1,.95]);
 // Halo do espelho e bandeja sobre a pedra da cuba.
 B.cx(led,5.262,1.22,9.72,5.268,1.235,11.06);
 // ---- Suíte master --------------------------------------------------------
 B.em('master');
 comoda(-2.5,12.28,-.3,12.72,.06,1);vaso(-2.15,.77,12.50,1.1,ceramica);vela(-.62,.77,12.50,.11);vela(-.5,.77,12.56,.07);
 B.cx(tapete,1.0,.064,13.35,4.2,.078,16.85,{r:.006});banco(1.42,14.3,1.86,15.9,.075);B.cx(terracota,1.40,.46,14.55,1.88,.55,14.98,{r:.02});
 lugar.planta.push([-2.95,.06,17.75,.2,1.0]);
 // ---- Banheiro master -----------------------------------------------------
 B.em('banho2');
 banqueta(.55,.06,23.55);for(const [dx,dy]of[[-.06,0],[.06,0],[0,.095]])rolo(.55+dx,.50+dy,23.55,'z',.30);
 B.cx(madeira,.93,.60,23.92,2.77,.622,24.10,{veio:'x',r:.006});vela(1.35,.622,24.0,.08);vela(1.47,.622,24.03,.05);B.cx(toalha,2.0,.622,23.94,2.28,.67,24.08,{r:.015});
 lugar.planta.push([-2.7,.06,23.55,1.2,.95]);

 // ---- Jardim sob a escada -------------------------------------------------
 B.em('escada');
 B.cx(pedra,2.05,.055,-1.5,3.7,.20,-.25,{r:.01});B.cx(terra,2.10,.19,-1.45,3.65,.208,-.30);
 const Rj=sorteio(8);for(let i=0;i<46;i++){const g=new THREE.IcosahedronGeometry(.03+Rj()*.035,1);g.scale(1,.6,1);B.geo(seixo,g,{p:V(2.15+Rj()*1.45,.215,-1.4+Rj()*1.05),r:[0,Rj()*6,0]});}
 lugar.capim.push([2.4,.2,-.65,0,.75],[2.75,.2,-1.15,2,.7],[3.35,.2,-1.2,3,.8]);lugar.agave.push([3.15,.2,-.65,1,.85]);

 // ---- Mesa da sala: livros -------------------------------------------------
 const livros=await gltf.loadAsync(BASE+'livros.glb');
 const LIV=[
  {n:'BOOK_JUNG_ROOT',p:[-.22,.413,-16.44],r:PI/2+.16,s:1.15,mao:[.20,.05,-.98],titulo:'O Livro Vermelho',sub:'Carl Gustav Jung · Liber Novus',texto:'O mergulho no inconsciente, de onde nascem os símbolos que uma marca usa para falar.'},
  {n:'BOOK_CAMPBELL_ROOT',p:[.17,.413,-15.90],r:PI/2-.22,s:1.35,mao:[.12,.03,-.66],titulo:'O Herói de Mil Faces',sub:'Joseph Campbell · 1949',texto:'O chamado, a prova e o retorno. A jornada que organiza toda boa narrativa.'}];
 const alvoMao=new THREE.Vector3(),giroMao=new THREE.Quaternion(),RETO=new THREE.Quaternion().setFromAxisAngle(V(0,1,0),PI/2+.05),CAPA=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(-1,0,0),V(0,0,1),V(0,1,0)));
 for(const l of LIV){const o=livros.scene.getObjectByName(l.n);const g=new THREE.Group();g.name='CASA_Book_'+l.n;g.position.set(...l.p);g.rotation.y=l.r;g.scale.setScalar(l.s);g.add(o);o.traverse(m=>{if(m.isMesh){casaMaterial(m.material);m.castShadow=m.receiveShadow=true;}});grupo.add(g);const folhear=prepararLivro(o,l.n.includes('JUNG')?'jung':'campbell');
  const e={v:0,alvo:0,base:g.position.clone(),q:g.quaternion.clone()};dinamicos.push(dt=>{if(Math.abs(e.v-e.alvo)<1e-3){if(e.v===e.alvo&&!e.v)return false;e.v=e.alvo;}else e.v+=(e.alvo-e.v)*Math.min(1,dt*4);
   if(e.alvo&&api.jogador&&Math.hypot(api.jogador.x-e.base.x,api.jogador.z-e.base.z)>2.4)e.alvo=0;const k=e.v,cam=api.camera;folhear(k);
   // Em primeira pessoa o livro vem para a mão e acompanha o olhar; em terceira, só se ergue da mesa.
   if(cam&&api.primeiraPessoa?.()){alvoMao.set(...l.mao);alvoMao.z*=Math.max(1,.98/cam.aspect);alvoMao.applyQuaternion(cam.quaternion).add(cam.position);g.position.lerpVectors(e.base,alvoMao,k);giroMao.copy(cam.quaternion).multiply(CAPA).multiply(RETO);g.quaternion.slerpQuaternions(e.q,giroMao,k);}
   else{g.position.copy(e.base).add(V(-.10*k,.50*k,-.16*k));g.quaternion.setFromAxisAngle(V(1,0,0),-.95*k).multiply(e.q);}
   return true;});
  interacoes.push({id:'livro-'+l.n,grupo:'livro',approach:l.n.includes('JUNG')?V(-.42,.07,-17.25):V(.62,.07,-17.25),triggerRadius:.62,texto:()=>e.alvo?'E · devolver o livro à mesa':'E · abrir '+l.titulo,acao:()=>e.alvo?'Devolver':'Pegar livro',ativar:({aviso})=>{e.alvo=e.alvo?0:1;if(e.alvo)aviso({titulo:l.titulo,sub:l.sub,texto:l.texto});}});}

 // ---- Escritório ----------------------------------------------------------
 B.em('escritorio');
 B.cx(tapete,6.55,4.2065,-9.9,11.6,4.219,-3.9,{r:.006});
 {const x0=8.35,x1=11.0,z0=-3.17,z1=-2.80,Rb=sorteio(41),tons=[0x132348,0x164dda,0xffda27,0xf3ece0,0xd9cbb6,0x8c3b2c,0x2f2c2a,0xb58a4c,0xe8e0d2,0x5b4636];
  for(let i=0;i<=3;i++){const x=x0+(x1-x0)*i/3;B.cx(preto,x-.012,4.206,z0,x+.012,6.95,z1);}
  const niveis=[4.30,4.80,5.30,5.80,6.30,6.80];for(const y of niveis){B.cx(madeira,x0,y,z0,x1,y+.03,z1,{veio:'x'});B.cx(led,x0+.02,y-.006,z1-.02,x1-.02,y,z1-.008);}
  for(let n=0;n<5;n++)for(let c=0;c<3;c++){const y=niveis[n]+.03,a=x0+(x1-x0)*c/3+.03,b=x0+(x1-x0)*(c+1)/3-.03;if((n*3+c)%7===3){vaso((a+b)/2-.1,y,(z0+z1)/2,.95,n&1?ceramica:areia);continue;}
   if((n*3+c)%7===5){let h=y;for(let i=0;i<4;i++){const w=.24-.02*i,t=.03+Rb()*.02;B.cx(cores,a+.08,h,z0+.05,a+.08+w,h+t,z0+.28,{cor:tons[Math.floor(Rb()*tons.length)]});h+=t;}B.torno(latao,a+.5,y,(z0+z1)/2,[[0,0],[.07,0],[.07,.012],[.012,.02],[.012,.1],[0,.1]],18);B.geo(latao,new THREE.TorusGeometry(.075,.012,8,28),{p:V(a+.5,y+.17,(z0+z1)/2)});continue;}
   let x=a;const fim=b-(Rb()*.28);while(x<fim){const w=.018+Rb()*.032,h=.22+Rb()*.15;B.cx(cores,x,y,z0+.03+Rb()*.03,x+w,y+h,z1-.06,{cor:tons[Math.floor(Rb()*tons.length)]});x+=w+.002;}}}
 lugar.planta.push([6.0,4.206,-10.75,.5,1.12],[13.2,4.206,-3.45,2.4,1.0]);
 // ---- Hall superior -------------------------------------------------------
 B.em('hall');
 B.cx(tapete,8.0,4.2065,-1.0,13.2,4.219,.6,{r:.006});
 B.cx(madeira,9.6,4.85,1.80,11.6,4.90,2.20,{veio:'x',r:.006});for(const x of[9.75,11.4])B.cx(bronze,x,4.206,1.86,x+.05,4.85,2.14);vaso(9.95,4.90,2.0,1.15,ceramica);vaso(10.25,4.90,2.05,.75,areia);B.cx(cores,10.9,4.90,1.9,11.25,4.94,2.13,{cor:0x132348});B.cx(cores,10.92,4.94,1.92,11.22,4.97,2.12,{cor:0xffda27});
 banco(9.7,-2.52,11.5,-2.10,4.206,linho);
 lugar.planta.push([13.35,4.206,1.78,.3,.85],[8.55,4.206,-2.2,1.5,.9]);

 // ---- Garagem -------------------------------------------------------------
 B.em('garagem');
 chao(epoxi,6.4,4.75,13.45,9.05,4.2055,1,1,'garagem');
 for(const z of[4.72,9.05])B.cx(led,6.4,4.205,z,13.45,4.212,z+.03);B.cx(led,6.37,4.205,4.72,6.4,4.212,9.08);
 for(let x=7.75;x<13.1;x+=.12)B.cx(madeira,x,4.30,11.19,x+.05,7.0,11.258);
 B.cx(preto,7.7,4.206,11.245,13.15,7.05,11.258);B.cx(led,7.7,7.0,11.17,13.15,7.015,11.19);
 // Bancada de ferramentas
 B.cx(madeira,9.3,5.05,10.62,12.7,5.11,11.18,{veio:'x',r:.008});B.cx(preto,9.35,4.206,10.68,10.5,5.05,11.15);B.cx(preto,11.5,4.206,10.68,12.65,5.05,11.15);for(const a of[9.35,11.5])for(let i=0;i<4;i++){B.cx(bronze,a+.03,4.26+i*.195,10.665,a+1.12,4.26+i*.195+.175,10.682);B.cx(latao,a+.45,4.35+i*.195,10.65,a+.70,4.36+i*.195,10.666);}
 B.cx(carvao,9.6,5.11,10.8,10.1,5.29,11.1,{r:.02});B.cil(cromo,10.4,5.11,10.9,5.33,.05);B.cil(escura,11.9,5.11,10.92,5.36,.07);
 for(const [x,y]of[[9.9,5.9],[10.25,5.9],[10.6,5.9]])B.barra(cromo,V(x,y,11.17),V(x,y+.42,11.17),.014);

 // Três portões seccionados: cinco painéis correm no trilho até o teto.
 const VAOS=[[2.80,5.20],[5.70,8.11],[8.59,11.01]],PAINEIS=5,H=.552,Y0=4.215,X0=13.475,RA=.20,TOPO=7.03-RA;
 const painel=[];{const L=new Lote(new THREE.Group());const w=2.44;L.cx(madeira,-.018,-H/2+.004,-w/2,.018,H/2-.004,w/2,{veio:'z'});for(let i=0;i<6;i++)L.cx(madeira,.018,-H/2+.012+i*.0905,-w/2+.02,.034,-H/2+.012+i*.0905+.074,w/2-.02,{veio:'z'});L.cx(preto,-.03,-H/2,-w/2-.012,.022,H/2,-w/2+.03);L.cx(preto,-.03,-H/2,w/2-.03,.022,H/2,w/2+.012);for(const e of L.grupos.values())painel.push({mat:e.mat,g:mergeGeometries(e.l)});}
 const portas=painel.map(({mat,g})=>{const i=new THREE.InstancedMesh(g,mat,15);i.name='CASA_Portao_'+mat.name+'_Seam';i.castShadow=i.receiveShadow=true;i.frustumCulled=false;grupo.add(i);return i;});
 const mm=new THREE.Matrix4(),qq=new THREE.Quaternion(),eixo=V(0,0,1);
 const trilho=s=>{const reta=TOPO-Y0,arco=RA*PI/2;if(s<=reta)return[X0,Y0+s,0];if(s<=reta+arco){const a=(s-reta)/RA;return[X0-RA+RA*Math.cos(a),TOPO+RA*Math.sin(a),a];}return[X0-RA-(s-reta-arco),TOPO+RA,PI/2];};
 const portoes=VAOS.map(([a,b],i)=>({z:(a+b)/2,v:i===1?1:0,alvo:i===1?1:0}));
 const pintar=i=>{const p=portoes[i],k=p.v*p.v*(3-2*p.v)*2.82;for(let n=0;n<PAINEIS;n++){const[x,y,a]=trilho(H*(n+.5)+k);qq.setFromAxisAngle(eixo,a);mm.compose(V(x,y,p.z),qq,V(1,1,1));for(const o of portas)o.setMatrixAt(i*PAINEIS+n,mm);}for(const o of portas)o.instanceMatrix.needsUpdate=true;p.no.position.y=p.v>.62?6:0;p.no.updateMatrixWorld(true);};
 const barreira=new THREE.MeshBasicMaterial({name:'CASA_Barreira',visible:false});
 portoes.forEach((p,i)=>{p.no=new THREE.Object3D();p.no.name='R30_SEAT_PORTAO_'+i;const c=new THREE.Mesh(new THREE.BoxGeometry(.12,2.8,2.5),barreira);c.name='CASA_PortaoColisor_'+i;c.position.set(X0,5.6,p.z);c.visible=false;p.no.add(c);grupo.add(p.no);pintar(i);
  dinamicos.push(dt=>{if(p.v===p.alvo)return false;const d=dt/2.6;p.v=p.alvo>p.v?Math.min(p.alvo,p.v+d):Math.max(p.alvo,p.v-d);pintar(i);return'sombra';});
  for(const x of[12.35,14.75])interacoes.push({id:'portao-'+i,grupo:'portao',approach:V(x,4.207,p.z),triggerRadius:1.05,texto:()=>p.alvo?'E · fechar o portão':'E · abrir o portão',acao:()=>p.alvo?'Fechar portão':'Abrir portão',ativar:({jogador})=>{if(p.alvo&&Math.abs(jogador.x-X0)<.6&&Math.abs(jogador.z-p.z)<1.4)return;p.alvo=p.alvo?0:1;}});
 });
 B.em('garagem');for(const[a,b]of VAOS)for(const z of[a-.02,b+.0]){B.cx(preto,X0-.05,4.206,z-.0,X0+.03,TOPO,z+.03);B.cx(preto,10.3,TOPO+RA-.05,z,X0-RA,TOPO+RA-.02,z+.03);}

 // ---- Terraço norte: estar com fogo ---------------------------------------
 const TN={x0:-1.30,x1:5.34,z0:-10.72,z1:-2.98},TS={x0:-1.30,x1:5.34,z0:2.66,z1:11.45};
 B.em('terracoN');chao(deck,TN.x0,TN.z0,TN.x1,TN.z1,4.203,1.5,3,'terracoN');
 for(const [x,z]of[[.35,-9.75],[4.9,-9.75],[.35,-4.0],[4.9,-4.0]])B.cx(preto,x-.045,4.2,z-.045,x+.045,6.78,z+.045);
 for(const z of[-9.75,-4.0])B.cx(preto,.20,6.70,z-.05,5.05,6.84,z+.05);for(const x of[.35,4.9])B.cx(preto,x-.045,6.70,-9.75,x+.045,6.84,-4.0);
 for(let z=-9.62;z<-4.05;z+=.185)B.cx(madeira,.22,6.84,z,5.03,6.94,z+.055,{veio:'x'});
 const sofa=(x0,z0,x1,z1,y,encosto)=>{B.cx(madeira,x0,y+.10,z0,x1,y+.20,z1,{veio:x1-x0>z1-z0?'x':'z'});for(const x of[x0+.08,x1-.14])for(const z of[z0+.08,z1-.14])B.cx(preto,x,y,z,x+.06,y+.1,z+.06);
  const aoLongoZ=z1-z0>x1-x0,n=Math.max(1,Math.round((aoLongoZ?z1-z0:x1-x0)/.95));for(let i=0;i<n;i++){const f=i/n,g=(i+1)/n;const a=aoLongoZ?[x0,z0+(z1-z0)*f]:[x0+(x1-x0)*f,z0],b=aoLongoZ?[x1,z0+(z1-z0)*g]:[x0+(x1-x0)*g,z1];B.cx(linho,a[0]+.008,y+.20,a[1]+.008,b[0]-.008,y+.42,b[1]-.008,{r:.06,seg:3});
   if(encosto==='+x')B.cx(linho,x1-.24,y+.40,a[1]+.02,x1-.02,y+.80,b[1]-.02,{r:.08,seg:3});if(encosto==='-z')B.cx(linho,a[0]+.02,y+.40,z0+.02,b[0]-.02,y+.80,z0+.24,{r:.08,seg:3});if(encosto==='+z')B.cx(linho,a[0]+.02,y+.40,z1-.24,b[0]-.02,y+.80,z1-.02,{r:.08,seg:3});}};
 sofa(3.75,-8.5,4.65,-4.65,4.203,'+x');sofa(1.35,-9.45,4.65,-8.55,4.203,'-z');
 const almofada=(x,y,z,r,mat,t=.44)=>B.geo(mat,new RoundedBoxGeometry(t,t,.14,3,.065),{p:V(x,y,z),r});
 almofada(4.28,4.82,-5.05,[.25,-PI/2,0],terracota);almofada(4.28,4.82,-7.7,[.25,-PI/2,0],oliva);almofada(2.0,4.82,-9.10,[-.25,0,0],terracota);almofada(3.55,4.82,-9.10,[-.25,0,0],carvao);
 // Mesa de fogo
 B.cx(escura,1.35,4.203,-7.05,2.75,4.52,-6.05,{r:.03});B.cx(pedra,1.28,4.52,-7.12,2.82,4.56,-5.98,{r:.01});B.cx(preto,1.70,4.555,-6.72,2.40,4.566,-6.38);
 for(let i=0;i<30;i++){const g=new THREE.IcosahedronGeometry(.028+Rj()*.02,0);B.geo(escura,g,{p:V(1.76+Rj()*.58,4.575,-6.66+Rj()*.22),r:[Rj()*6,Rj()*6,0]});}
 const fogo=chama();fogo.position.set(2.05,4.57,-6.55);grupo.add(fogo);let aceso=true;fogo.visible=true;
 interacoes.push({id:'fogo',grupo:'fogo',approach:V(2.05,4.207,-5.35),triggerRadius:.85,texto:()=>aceso?'E · apagar o fogo':'E · acender o fogo',acao:()=>aceso?'Apagar':'Acender',ativar:()=>{aceso=!aceso;fogo.visible=aceso;}});
 for(const z of[-5.4,-6.6,-7.6])assentos.push({id:'CASA_SofaTerraco_'+z,label:'Sofá do terraço',position:[4.02,4.207,z],cushionY:4.623,approach:[3.42,4.207,z],yaw:-PI/2,triggerRadius:.62});
 const jardineira=(x0,z0,x1,z1,y,h=.46,mat=pedra)=>{const e=.04;B.cx(mat,x0,y,z0,x1,y+h,z0+e);B.cx(mat,x0,y,z1-e,x1,y+h,z1);B.cx(mat,x0,y,z0+e,x0+e,y+h,z1-e);B.cx(mat,x1-e,y,z0+e,x1,y+h,z1-e);B.cx(terra,x0+e,y+h-.10,z0+e,x1-e,y+h-.05,z1-e);return y+h-.06;};
 const plantar=(x0,z0,x1,z1,y,seq,passo=.42)=>{const R=sorteio(Math.round((x0*31+z0*17)*100)),lz=z1-z0,lx=x1-x0,n=Math.max(1,Math.floor(Math.max(lx,lz)/passo));for(let i=0;i<n;i++){const t=(i+.5)/n,k=seq[i%seq.length];lugar[k].push([lx>lz?x0+lx*t:(x0+x1)/2+(R()-.5)*.06,y,lx>lz?(z0+z1)/2+(R()-.5)*.06:z0+lz*t,R()*6.28,.85+R()*.3]);}};
 {const y=jardineira(-.9,-10.62,.9,-10.12,4.203);plantar(-.9,-10.62,.9,-10.12,y,['capim','lavanda','capim','agave']);const y2=jardineira(1.6,-10.62,5.2,-10.12,4.203);plantar(1.6,-10.62,5.2,-10.12,y2,['capim','capim','lavanda']);const y3=jardineira(1.0,-3.55,4.6,-3.08,4.203,.40);plantar(1.0,-3.55,4.6,-3.08,y3,['lavanda','agave','lavanda','capim']);}
 // ---- Terraço sul: espelho d'água e anel da jornada ------------------------
 let anel;B.em('terracoS');chao(deck,TS.x0,TS.z0,TS.x1,TS.z1,4.203,-1.5,3,'terracoS');
 {const x0=.55,x1=4.45,z0=4.3,z1=9.7,y=4.203,e=.16,h=.34;B.cx(pedra,x0,y,z0,x1,y+h,z0+e,{r:.012});B.cx(pedra,x0,y,z1-e,x1,y+h,z1,{r:.012});B.cx(pedra,x0,y,z0+e,x0+e,y+h,z1-e,{r:.012});B.cx(pedra,x1-e,y,z0+e,x1,y+h,z1-e,{r:.012});B.cx(escura,x0+e,y,z0+e,x1-e,y+.03,z1-e);
  const g=new THREE.PlaneGeometry(x1-x0-2*e,z1-z0-2*e);g.rotateX(-PI/2);g.translate((x0+x1)/2,y+h-.05,(z0+z1)/2);const w=new THREE.Mesh(g,agua);w.name='CASA_Water_Espelho';w.receiveShadow=true;grupo.add(w);
  B.cx(led,x0-.004,y+.01,z0+.05,x0,y+.022,z1-.05);
  B.cil(escura,2.5,y,7.0,y+h+.02,.34,.34,32);const t=new THREE.TorusGeometry(.92,.055,16,72);t.rotateY(PI/2);
  // Peça solta do lote: ela gira quando a jornada se completa.
  const ga=new THREE.Group();ga.name='CASA_Anel';ga.position.set(2.5,y+h+.96,7.0);anel={grupo:ga,esferas:[],semSombra(){ga.traverse(o=>{o.castShadow=false;});}};const pecas=[t];
  for(let i=0;i<12;i++){const a=i/12*PI*2,p=V(0,Math.cos(a)*.76,Math.sin(a)*.76),s=new THREE.SphereGeometry(i%3?.022:.045,12,8);s.translate(p.x,p.y,p.z);pecas.push(s);anel.esferas.push(p);}
  const m=new THREE.Mesh(mergeGeometries(pecas),latao);m.name='CASA_Anel_Latao';m.castShadow=m.receiveShadow=true;ga.add(m);grupo.add(ga);}
 interacoes.push({id:'anel',grupo:'anel',approach:V(-.05,4.207,7.0),triggerRadius:1.0,texto:()=>'E · conhecer a escultura',acao:()=>'Ver escultura',ativar:({aviso})=>aviso({titulo:'O anel da jornada',sub:'Escultura · doze estágios',texto:'Partida, iniciação e retorno. O ciclo do herói desenhado como um caminho que volta transformado.'})});
 {const y=jardineira(1.0,10.75,5.2,11.3,4.203);plantar(1.0,10.75,5.2,11.3,y,['capim','lavanda','capim','agave']);const y2=jardineira(1.0,2.8,4.4,3.3,4.203,.40);plantar(1.0,2.8,4.4,3.3,y2,['lavanda','capim','lavanda','agave']);}
 // Oliveira em vaso
 const oliveira=(x,y,z,s=1)=>{B.torno(areia,x,y,z,[[0,0],[.30,0],[.42,.30],[.44,.52],[.40,.52],[.37,.42],[0,.42]].map(a=>[a[0]*s,a[1]*s]),32);B.cil(terra,x,y+.40*s,z,y+.44*s,.37*s,.37*s,20);
  const T=V(x+.05,y+1.45*s,z);B.geo(casca,tubo([V(x,y+.4*s,z),V(x+.07*s,y+.85*s,z-.05*s),V(x-.03*s,y+1.15*s,z+.04*s),T],.06*s,.04*s));const cs=[[.30,2.05,.12,.52],[-.33,1.95,-.14,.50],[.02,2.35,-.05,.50],[-.05,1.95,.38,.42]];
  for(const[i,k]of cs.entries()){B.geo(casca,tubo([T,V(x+k[0]*.5*s,y+(1.45+(k[1]-1.45)*.55)*s,z+k[2]*.5*s),V(x+k[0]*s,y+k[1]*s,z+k[2]*s)],.035*s,.012*s,5,5));const g=copa(91+i*7+Math.round(x*10),k[3]*s,620);g.translate(x+k[0]*s,y+k[1]*s,z+k[2]*s);B.geo(folha,g,{uv:0});}};
 oliveira(-.45,4.203,10.6,1.15);oliveira(-.45,4.203,3.45,1.0);

 // ---- Deck da piscina -----------------------------------------------------
 B.em('deckN');
 const ombrelone=(x,z)=>{const y=.10,h=2.72;B.cil(escura,x,y,z,y+.09,.30,.30,28);B.cil(madeira,x,y+.09,z,y+h+.28,.026,.024,14);
  const L=1.5,cume=V(x,y+h+.22,z);const c=[[-L,-L],[L,-L],[L,L],[-L,L]].map(([a,b])=>V(x+a,y+h-.30,z+b));for(let i=0;i<4;i++){const a=c[i],b=c[(i+1)%4],n=8,pts=[],uv=[];const P=(u,v)=>{const q=a.clone().lerp(b,v).lerp(cume,1-u);q.y-=Math.sin(u*PI)*.055+Math.sin(v*PI)*.045*u;return q;};for(let r=0;r<6;r++)for(let s=0;s<n;s++){const A=P(r/6,s/n),D=P(r/6,(s+1)/n),E=P((r+1)/6,s/n),F=P((r+1)/6,(s+1)/n);for(const q of r?[A,E,F,A,F,D]:[A,E,F])pts.push(q.x,q.y,q.z);}
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));g.computeVertexNormals();B.geo(linho,g);B.barra(madeira,cume,a,.011,6);
   const m=a.clone().lerp(b,.5);const saia=new THREE.BoxGeometry(a.distanceTo(b),.11,.006);if(Math.abs(a.x-b.x)<.01)saia.rotateY(PI/2);saia.translate(m.x,m.y-.075,m.z);B.geo(linho,saia);}
  for(const q of c)B.barra(madeira,V(x,y+h-.55,z),V((x+q.x)/2,cume.y-.24,(z+q.z)/2),.008,6);};
 const lanterna=(x,z,h=.42)=>{const y=.10,r=.10;for(const a of[-1,1])for(const b of[-1,1])B.cx(preto,x+a*r-.008,y,z+b*r-.008,x+a*r+.008,y+h,z+b*r+.008);B.cx(preto,x-r-.01,y,z-r-.01,x+r+.01,y+.02,z+r+.01);B.cx(preto,x-r-.01,y+h,z-r-.01,x+r+.01,y+h+.02,z+r+.01);B.cil(cera,x,y+.02,z,y+h*.55,.045,.045,14);B.geo(led,new THREE.SphereGeometry(.013,8,8),{p:V(x,y+h*.55+.02,z),s:V(1,1.8,1)});};
 ombrelone(-6.12,-13.85);lanterna(-9.25,-11.4);lanterna(-9.25,-16.35,.34);
 for(const z of[-15.2,-12.5])rolo(-6.72,.86,z,'z',.36,.06);
 {const y=jardineira(-5.42,-10.9,-4.92,-8.3,.10,.44);plantar(-5.42,-10.9,-4.92,-8.3,y,['capim','agave','lavanda','capim']);}
 B.em('deckS');ombrelone(-6.12,14.8);lanterna(-9.25,12.1);lanterna(-9.25,17.6,.34);for(const z of[13.3,16.3])rolo(-6.72,.86,z,'z',.36,.06);
 {const y=jardineira(-5.42,8.2,-4.92,11.0,.10,.44);plantar(-5.42,8.2,-4.92,11.0,y,['capim','lavanda','agave','capim']);const y2=jardineira(-5.42,18.9,-4.92,21.7,.10,.44);plantar(-5.42,18.9,-4.92,21.7,y2,['capim','lavanda','capim']);}
 // Cabana com cortinas de linho
 B.em('cabana');{const x0=-8.35,x1=-6.05,z0=-3.2,z1=-.7,y=.10;for(const x of[x0,x1])for(const z of[z0,z1])B.cx(madeira,x-.045,y,z-.045,x+.045,y+2.45,z+.045);for(const x of[x0,x1])B.cx(madeira,x-.04,y+2.40,z0-.15,x+.04,y+2.52,z1+.15,{veio:'z'});for(const z of[z0,z1])B.cx(madeira,x0-.15,y+2.40,z-.04,x1+.15,y+2.52,z+.04,{veio:'x'});for(let x=x0;x<=x1+.01;x+=.164)B.cx(madeira,x-.02,y+2.52,z0-.15,x+.02,y+2.59,z1+.15,{veio:'z'});
  B.cx(madeira,x0+.10,y+.06,z0+.10,x1-.10,y+.22,z1-.10,{veio:'z'});B.cx(linho,x0+.13,y+.22,z0+.13,x1-.13,y+.42,z1-.13,{r:.07,seg:3});for(let i=0;i<3;i++){almofada(x1-.32,y+.63,z0+.55+i*.70,[.3,-PI/2,0],[boucle,terracota,boucle][i],.5);}almofada(x1-.58,y+.60,z0+.95,[.35,-PI/2+.2,0],oliva,.40);
  const pano=(cx,cz,larg,ao)=>{const g=new THREE.PlaneGeometry(larg,2.28,22,1),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,Math.sin(p.getX(i)/larg*PI*11)*.035);g.computeVertexNormals();if(ao)g.rotateY(PI/2);g.translate(cx,y+1.25,cz);B.geo(cortina,g);};pano(x1+.02,z0+.25,.5,true);pano(x1+.02,z1-.25,.5,true);pano(x0+.25,z0-.02,.38,false);pano(x0+.25,z1+.02,.38,false);pano(x1-.25,z0-.02,.42,false);pano(x1-.25,z1+.02,.42,false);
  assentos.push({id:'CASA_Cabana',label:'Cabana',position:[-7.75,.107,-1.95],cushionY:.52,approach:[-8.85,.107,-1.95],yaw:-PI/2,triggerRadius:.8});}
 // Chuveiros, luz geral e praça
 const chuva=chuveiro();chuva.visible=false;grupo.add(chuva);
 interacoes.push({id:'ducha',grupo:'ducha',approach:V(.45,.07,9.25),triggerRadius:.95,texto:()=>chuva.visible?'E · fechar a ducha':'E · abrir a ducha',acao:()=>chuva.visible?'Fechar ducha':'Abrir ducha',ativar:()=>{chuva.visible=!chuva.visible;}});

 // Praça superior: canteiros ao longo do passeio e das bordas do gramado.
 {const R=sorteio(77);for(let z=-12.0;z<12.1;z+=.62){const k=['lavanda','capim','lavanda','lavanda','agave'][Math.floor(R()*5)];lugar[k].push([-3.98+(R()-.5)*.22,4.30,z+(R()-.5)*.2,R()*6.28,.85+R()*.35]);}
  for(const[z,s]of[[-13.0,-1],[13.15,1]])for(let x=-.4;x<6;x+=.55){lugar[['capim','lavanda','capim','agave'][Math.floor(R()*4)]].push([x,4.30,z+s*R()*.5,R()*6.28,.9+R()*.4]);if(R()<.28)lugar.pedra.push([x+.2,4.31,z+s*(.5+R()*.7),R()*6.28,.7+R()*.9]);}}

 // ---- Instâncias ----------------------------------------------------------
 const vasoOrig=V(.2,.055,1.9);const planta=extrair(raiz,o=>/R25_(Leaf_(Dark|Light|Mature)|Pottery|Stem|Ceramic_Sand)|MAT_Soil/.test(o.material.name)&&!/Vein/.test(o.name),new THREE.Box3(V(-.75,.04,1.25),V(1.0,2.1,2.75)),vasoOrig);
 instanciar(grupo,'Vaso',planta,lugar.planta);
 const poltrona=extrair(raiz,o=>/LivingArmchair/.test(o.name),new THREE.Box3(V(-1.95,.04,-14.7),V(-.55,1.3,-13.3)),V(-1.25,.055,-14.01));
 instanciar(grupo,'Poltrona',poltrona,[[-2.35,.062,3.05,-.6],[-2.3,.062,15.9,-2.2],[-2.2,.062,14.2,-.9]]);
 const porLado=l=>{const z=new Map();for(const p of l){const k=(p[1]>3?'a':'b')+Math.floor((p[2]+30)/14);(z.get(k)||z.set(k,[]).get(k)).push(p);}return z;};
 for(const[k,g]of[['capim',capim(3)],['lavanda',lavanda(5)],['agave',agave(9)]])for(const[z,l]of porLado(lugar[k]))instanciar(grupo,k+z,[{mat:folha,g}],l);
 {const g=new THREE.IcosahedronGeometry(.24,2),p=g.attributes.position;for(let i=0;i<p.count;i++){const q=V().fromBufferAttribute(p,i),n=1+.16*Math.sin(q.x*17+1)+.12*Math.sin(q.z*21)+.08*Math.sin(q.y*29);p.setXYZ(i,q.x*n*1.25,q.y*n*.7,q.z*n);}g.computeVertexNormals();instanciar(grupo,'pedras',[{mat:M('MAT_Granite'),g}],lugar.pedra);}

 // ---- Galeria do corredor: passadeira -------------------------------------
 B.em('galeria');B.cx(tapete,5.86,.060,1.9,6.72,.076,11.9,{r:.006});
 const jornada=criarJornada({B,grupo,interacoes,dinamicos,api,nova,sorteio,anel,mat:{madeira,preto,latao,cromo,ceramica,cores}});
 const lotes=B.fechar();
 // Pontos de luz internos: posição e alcance.
 const L=[[1.8,2.0,-10.4,5.5],[2.3,2.1,-5.5,4.5],[.2,2.3,-16.2,5.5],[3.2,.95,1.9,3.2],[3.2,.95,4.3,3.2],[3.6,.95,13.8,3.4],[3.6,.95,16.4,3.4],[4.6,1.9,10.4,3.6],[5.4,1.9,24,4],[1.5,2.6,20.5,4.5],[9.5,6.7,-7,6.5],[10.6,6.9,-.2,5],[9.8,6.9,6.9,7],[3,2.2,-1,3.6]];
 L.forEach((l,i)=>uniforms.casaLuzes.value[i].set(...l));
 return{grupo,jornada,livrosAlvo:V(-.03,.43,-16.17),interacoes,assentos,lotes,fogo,
  atualizar(dt){let sombra=false,mudou=false;for(const f of dinamicos){const r=f(dt);if(r){mudou=true;if(r==='sombra')sombra=true;}}return{mudou,sombra};}};
}

function chama(){
 const g=new THREE.BufferGeometry(),p=[],u=[],s=[];const R=sorteio(4);for(let i=0;i<9;i++){const x=(R()-.5)*.52,z=(R()-.5)*.14,a=R()*PI,w=.10+R()*.05,h=.30+R()*.24,d=[Math.cos(a)*w,Math.sin(a)*w*.6],k=R()*10;for(const[q,v]of[[-1,0],[1,0],[1,1],[-1,0],[1,1],[-1,1]]){p.push(x+d[0]*q,v*h,z+d[1]*q);u.push(q,v);s.push(k);}}
 g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setAttribute('fase',new THREE.Float32BufferAttribute(s,1));
 const m=new THREE.ShaderMaterial({name:'CASA_Fogo_LED',transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{casaTempo:uniforms.casaTempo},
  vertexShader:'attribute float fase;varying vec2 q;varying float k;uniform float casaTempo;void main(){q=uv;k=fase;vec3 p=position;p.x+=sin(casaTempo*5.0+fase*3.0+uv.y*4.0)*.035*uv.y;p.y*=.82+.18*sin(casaTempo*7.0+fase*5.0);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);}',
  fragmentShader:'varying vec2 q;varying float k;uniform float casaTempo;void main(){float y=q.y,w=(1.0-y)*(.35+.65*smoothstep(0.0,.25,y))+.02;float n=.12*sin(y*11.0-casaTempo*9.0+k)+.08*sin(y*23.0-casaTempo*13.0+k*2.0);float d=abs(q.x+n*y)/max(w,.02);float a=smoothstep(1.0,.15,d)*smoothstep(1.0,.55,y)*smoothstep(0.0,.08,y);vec3 c=mix(vec3(1.0,.24,.03),vec3(1.0,.78,.32),smoothstep(.9,.1,d+y*.6));gl_FragColor=vec4(c*a*1.15,a);\n#include <colorspace_fragment>\n}'});
 const o=new THREE.Mesh(g,m);o.name='CASA_Fogo';o.userData.semSombra=true;o.renderOrder=3;return o;
}
function chuveiro(){
 const R=sorteio(6),p=[],f=[];for(let i=0;i<240;i++){const x=.5+(R()-.5)*.34,z=10.95+(R()-.5)*.34,k=R();p.push(x,0,z,x,1,z);f.push(k,k);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('fase',new THREE.Float32BufferAttribute(f,1));
 const m=new THREE.ShaderMaterial({name:'CASA_Ducha_Water',transparent:true,depthWrite:false,uniforms:{casaTempo:uniforms.casaTempo},vertexShader:'attribute float fase;uniform float casaTempo;varying float a;void main(){float t=fract(fase+casaTempo*1.7);vec3 p=position;float e=position.y;p.y=2.32-t*2.24+e*.10;a=.20+.25*e;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);}',fragmentShader:'varying float a;void main(){gl_FragColor=vec4(.88,.95,1.0,a);}'});
 const o=new THREE.LineSegments(g,m);o.name='CASA_Ducha';o.frustumCulled=false;return o;
}
