import * as THREE from 'three';

// Luz, vidro, água e materiais da casa. Nada aqui adiciona uma passada de
// cena: o vidro e a água deixam de usar transmissão (que desenhava a casa duas
// vezes) e a luz interna vem de duas sondas assadas, lidas no próprio material.

const BASE='./melhorias/';
export const uniforms={
 casaTempo:{value:0},
 casaNoite:{value:0},               // 0 tarde, 1 luzes acesas
 casaSonda:{value:null},casaSondaLigada:{value:0},
 casaAguaN:{value:null},
 casaGanho:{value:new THREE.Vector2(2.8,.07)},
 casaLuzes:{value:Array.from({length:14},()=>new THREE.Vector4(0,-99,0,1))}
};

const COMUM=/* glsl */`
uniform float casaTempo,casaNoite,casaSondaLigada;
uniform sampler2D casaSonda,casaAguaN;
uniform vec4 casaLuzes[14];
uniform vec2 casaGanho;
float casaCaixa(vec3 p,vec3 lo,vec3 hi,float s){vec3 a=smoothstep(lo-s,lo+s,p)*(1.0-smoothstep(hi-s,hi+s,p));return a.x*a.y*a.z;}
vec3 casaParalaxe(vec3 p,vec3 d,vec3 lo,vec3 hi,vec3 c){vec3 i=1.0/(d+vec3(1e-5));vec3 a=max((hi-p)*i,(lo-p)*i);return p+d*max(.05,min(min(a.x,a.y),a.z))-c;}
// Duas sondas num atlas só (coluna = ambiente, linha = rugosidade), em projeção
// octaédrica. Uma leitura curta no lugar de quatro textureCubeUV embutidos.
vec3 casaLeSonda(float qual,vec3 d,float rug){
 d/=abs(d.x)+abs(d.y)+abs(d.z);
 vec2 o=d.y>=0.0?d.xz:(1.0-abs(d.zx))*vec2(d.x>=0.0?1.0:-1.0,d.z>=0.0?1.0:-1.0);
 vec2 u=(o*.5+.5)*${(1-2*4/256).toFixed(6)}+${(4/256).toFixed(6)};
 float n=clamp(rug,0.0,1.0)*4.0,b=min(floor(n),3.0);
 vec2 e=vec2(.5,.2);u.x+=qual;
 return mix(textureLod(casaSonda,(u+vec2(0.0,b))*e,0.0).rgb,textureLod(casaSonda,(u+vec2(0.0,b+1.0))*e,0.0).rgb,n-b);
}
`;

// Constantes compartilhadas com ferramentas/assar-sondas (posição das câmeras).
export const SONDAS={
 sala:{centro:[1.6,1.7,-11],lo:[-3.6,.05,-21],hi:[7.1,3.55,1]},
 suites:{centro:[-.6,1.6,15.2],lo:[-3.6,.05,1],hi:[7.1,3.58,26.2]}
};
const v3=a=>`vec3(${a.map(n=>n.toFixed(3)).join(',')})`;
const S=SONDAS;

const LUZ=/* glsl */`
#include <lights_fragment_maps>
#if defined(USE_ENVMAP)&&defined(STANDARD)&&defined(ENVMAP_TYPE_CUBE_UV)
{
 mat3 casaR=mat3(viewMatrix);
 vec3 casaP=cameraPosition-vViewPosition*casaR;
 vec3 casaNm=normalize(geometryNormal*casaR);
 vec3 casaPi=casaP+casaNm*.05;
 float sala=casaCaixa(casaPi,${v3([-3.6,-.2,-21])},${v3([7.25,3.6,1.02])},.02);
 float suites=casaCaixa(casaPi,${v3([-3.6,-.2,1.02])},${v3([7.25,3.62,26.2])},.02);
 float alto=casaCaixa(casaPi,${v3([5.3,4.1,-11.5])},${v3([13.75,7.45,11.6])},.05);
 float dentro=max(sala,suites);
 if(dentro>.01){
  float fundo=smoothstep(-3.4,6.8,casaP.x);float dia=1.0-.86*casaNoite;
  vec3 d=reflect(-geometryViewDir,geometryNormal);
  d=normalize(mix(d,geometryNormal,material.roughness*material.roughness))*casaR;
  if(casaSondaLigada>.5){
   vec3 r,ir;
   bool frente=sala>=suites;float qual=frente?0.0:1.0;
   r=casaLeSonda(qual,casaParalaxe(casaPi,d,${v3(S.sala.lo)}*vec3(1,1,0)+vec3(0,0,frente?${S.sala.lo[2].toFixed(1)}:${S.suites.lo[2].toFixed(1)}),frente?${v3(S.sala.hi)}:${v3(S.suites.hi)},frente?${v3(S.sala.centro)}:${v3(S.suites.centro)}),material.roughness);
   ir=casaLeSonda(qual,casaNm,1.0);
   // Rebatimentos que a sonda não resolve: devolve energia e neutraliza o marrom.
   ir=mix(vec3(dot(ir,vec3(.2126,.7152,.0722))),ir,.38)*casaGanho.x+vec3(.92,.96,1.0)*casaGanho.y;
   r=mix(vec3(dot(r,vec3(.2126,.7152,.0722))),r,.7);
   radiance=mix(radiance,r*CASA_SONDA*dia,dentro);
   #ifdef USE_CLEARCOAT
    clearcoatRadiance=mix(clearcoatRadiance,r*CASA_SONDA*dia,dentro);
   #endif
   iblIrradiance=mix(iblIrradiance,ir*CASA_SONDA*dia*PI*(1.35-.55*fundo),dentro);
   irradiance*=mix(1.0,.62-.24*fundo,dentro);
  }
 }
 float aceso=max(dentro,alto);
 if(aceso>.01){
  vec3 luz=vec3(0.0);
  for(int i=0;i<14;i++){vec3 L=casaLuzes[i].xyz-casaP;float q=dot(L,L);float a=1.0-smoothstep(0.0,casaLuzes[i].w*casaLuzes[i].w,q);luz+=a*a*(.35+.65*max(0.0,dot(casaNm,L)/sqrt(q+.01)))/(.35+q);}
  irradiance+=luz*vec3(1.0,.62,.32)*(.45+3.4*casaNoite)*aceso;
 }
 // Pavilhão superior: o teto recebe o sol devolvido pelo piso claro.
 irradiance+=vec3(.85,.70,.54)*alto*max(0.0,-casaNm.y)*.75*(1.0-.95*casaNoite);
 // Cáusticas no fundo e nas paredes submersas da piscina.
 if(casaP.y<.05&&casaP.x<-9.93&&casaP.x>-14.2&&casaP.z>-20.6&&casaP.z<20.5){
  vec2 q=casaP.xz*.55+casaP.y*.4;
  float k=texture2D(casaAguaN,q+casaTempo*.018).r+texture2D(casaAguaN,q*1.31-casaTempo*.014).g-1.0;
  k=pow(1.0-min(1.0,abs(k)*5.0),3.0);
  reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(.75,1.0,.95)*k*.55*exp(min(0.0,casaP.y)*.5)*(1.0-.6*casaNoite)+diffuseColor.rgb*vec3(.06,.34,.46)*casaNoite*(.6+k);
 }
}
#endif
`;

const FRAG_AGUA=/* glsl */`
{
 mat3 aR=mat3(viewMatrix);vec3 aP=cameraPosition-vViewPosition*aR;
 vec2 q=aP.xz;float f=1.0/(1.0+length(vViewPosition)*.035);
 vec3 n1=texture2D(casaAguaN,q*.38+vec2(casaTempo*.016,-casaTempo*.011)).xyz*2.0-1.0;
 vec3 n2=texture2D(casaAguaN,q.yx*.83-vec2(casaTempo*.021,casaTempo*.009)).xyz*2.0-1.0;
 vec3 n3=texture2D(casaAguaN,q*.11+vec2(casaTempo*.004)).xyz*2.0-1.0;
 vec2 o=(n1.xy*.5+n2.xy*.35+n3.xy*.5)*(.07+.13*f);
 vec3 onda=normalize(vNormal)*aR;
 vec3 base=normalize(vec3(o.x+onda.x*2.2,1.0,o.y+onda.z*2.2));
 #ifndef CASA_QUEDA
 normal=normalize(aR*base);
 #endif
}
`;
const SAIDA_AGUA=/* glsl */`
{
 float ndv=max(.02,dot(normal,normalize(vViewPosition)));
 vec3 spec=reflectedLight.directSpecular+reflectedLight.indirectSpecular;
 #ifdef USE_CLEARCOAT
  spec+=clearcoatSpecularDirect+clearcoatSpecularIndirect;
 #endif
 float refr=sqrt(1.0-(1.0-ndv*ndv)/1.77);
 float caminho=CASA_FUNDURA/refr;
 float a=1.0-exp(-caminho*.62);
 vec3 raso=vec3(.055,.34,.36),fundo=vec3(.006,.105,.16);
 #ifndef CASA_QUEDA
 raso+=vec3(-.02,.05,.10)*casaNoite;fundo+=vec3(.0,.05,.09)*casaNoite;
 #endif
 vec3 cor=mix(raso,fundo,1.0-exp(-caminho*.42))*(.55+.25*clamp(dot(reflectedLight.directDiffuse,vec3(.4)),0.0,1.0));
 float F=.02+.98*pow(1.0-ndv,5.0);
 a=clamp(a+F*(1.0-a),0.0,1.0);
 gl_FragColor=vec4((cor*(1.0-F)*(1.0-exp(-caminho*.62))+min(spec,vec3(6.0)))/max(a,.02),a);
}
`;
const SAIDA_VIDRO=/* glsl */`
{
 vec3 spec=reflectedLight.directSpecular+reflectedLight.indirectSpecular;
 float ndv=abs(dot(normalize(normal),normalize(vViewPosition)));
 float F=.045+.80*pow(1.0-ndv,5.0);
 vec3 tinta=vec3(.012,.018,.018);
 spec=min(spec,vec3(3.0))*CASA_VIDRO;
 float a=clamp(max(F*.55,max(spec.r,max(spec.g,spec.b))*.75)+.03,0.0,.92);
 gl_FragColor=vec4((spec+tinta)/a,a);
}
`;
// Freijó: a textura original é quase preta e muito vermelha. A curva preserva
// os veios e leva a madeira para nogueira natural.
const MADEIRA=/* glsl */`
#include <map_fragment>
{float l=dot(diffuseColor.rgb,vec3(.42,.45,.13));float t=clamp(l/.052,0.0,1.6);diffuseColor.rgb=mix(vec3(.050,.024,.012),vec3(.235,.128,.066),t)*(.92+.16*fract(l*37.0));}
`;
const FOLHA=/* glsl */`
#include <lights_fragment_end>
#if NUM_DIR_LIGHTS>0
{vec3 L=directionalLights[0].direction;float s=pow(max(0.0,dot(-geometryViewDir,L)),3.0);reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.15,1.2,.45)*directionalLights[0].color*(.10+.38*s)*max(.25,-dot(geometryNormal,L));}
#endif
`;

function troca(texto,de,para){if(!texto.includes(de))throw new Error('Trecho de shader ausente: '+de);return texto.replace(de,para);}

function aplicarShader(shader){
 const tipo=this.userData.casa||'';
 Object.assign(shader.uniforms,uniforms);
 let f=shader.fragmentShader;
 f=troca(f,'#include <common>','#include <common>\n#define CASA_SONDA 1.0\n'+COMUM);
 // As funções de leitura da sonda só existem com envMap; a ordem importa.
 f=troca(f,'#include <lights_fragment_maps>',LUZ);
 if(tipo==='madeira')f=troca(f,'#include <map_fragment>',MADEIRA);
 if(tipo==='folha')f=troca(f,'#include <lights_fragment_end>',FOLHA);
 if(tipo==='agua'||tipo==='queda'){
  f=`#define CASA_FUNDURA ${(this.userData.fundura||1.5).toFixed(2)}\n${tipo==='queda'?'#define CASA_QUEDA\n':''}`+f;
  f=troca(f,'#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+FRAG_AGUA);
  f=troca(f,'#include <opaque_fragment>',SAIDA_AGUA);
 }
 if(tipo==='vidro')f=`#define CASA_VIDRO ${(this.userData.reflexo||1).toFixed(2)}\n`+troca(f,'#include <opaque_fragment>',SAIDA_VIDRO);
 if(tipo==='folha')shader.vertexShader='uniform float casaTempo;\n'+troca(shader.vertexShader,'#include <begin_vertex>',`#include <begin_vertex>
 {vec3 cw=(modelMatrix*vec4(position,1.0)).xyz;float cv=sin(casaTempo*1.3+cw.x*.9+cw.z*.7)+.5*sin(casaTempo*2.9+cw.x*2.3+cw.y*3.1);transformed+=(vec4(cv*.006,0.0,cv*.004,0.0)*modelMatrix).xyz;}`);
 shader.fragmentShader=f;
}
function chaveShader(){return'casa:'+(this.userData.casa||'')+':'+(this.userData.fundura||'')+':'+(this.userData.reflexo||'');}

export function casaMaterial(material,tipo,extra){
 if(!material.isMeshStandardMaterial||material.userData.casaPronto)return material;
 if(tipo)material.userData.casa=tipo;Object.assign(material.userData,extra||{},{casaPronto:true});
 material.onBeforeCompile=aplicarShader;material.customProgramCacheKey=chaveShader;return material;
}

export function materialAgua(fundura=1.6,nome='CASA_Water'){
 const m=new THREE.MeshStandardMaterial({name:nome,color:0xffffff,roughness:.05,metalness:0,transparent:true,depthWrite:false,envMapIntensity:1.5});
 return casaMaterial(m,'agua',{fundura});
}

function virarAgua(m,fundura,tipo){
 m.transmission=0;m.thickness=0;m.transparent=true;m.depthWrite=false;m.normalMap=null;m.roughness=.05;m.envMapIntensity=1.5;m.side=THREE.FrontSide;
 if('clearcoat'in m)m.clearcoat=0;casaMaterial(m,tipo,{fundura});
}
function virarVidro(m,reflexo){
 m.transmission=0;m.thickness=0;m.transparent=true;m.opacity=1;m.depthWrite=false;m.roughness=.02;m.forceSinglePass=true;m.color.set(0xffffff);
 if('clearcoat'in m)m.clearcoat=0;casaMaterial(m,'vidro',{reflexo});
}

const AJUSTE={
 MAT_Limestone:{roughness:.50,color:0xfff6ea,normal:.10,env:1.0},
 MAT_Limestone_Slab:{roughness:.74,color:0xfff4e6},
 R28_Concrete_Warm:{color:0xfff3e4,roughness:.86},
 R28_Plaster_Warm:{color:0xfffaf2},
 MAT_Dark_Stone:{roughness:.55},MAT_Granite:{roughness:.7},R28_Stone_Coffee:{roughness:.42},
 MAT_Chrome:{roughness:.16},MAT_BlackMetal:{roughness:.5},MAT_Anodized_Bronze:{roughness:.46},
 MAT_Mirror:{roughness:.02,color:0xf4f4f4},MAT_LED_Warm:{emissive:4.2},
 MAT_Leather_Tan:{roughness:.72},R28_Asphalt:{roughness:.92}
};
const ORIGINAIS=new WeakSet();

export function melhorarMateriais(raiz){
 raiz.traverse(o=>{
  if(!o.isMesh)return;
  for(const m of [].concat(o.material)){
   if(!m||ORIGINAIS.has(m))continue;ORIGINAIS.add(m);const n=m.name||'';
   if(n==='MAT_Glass_Architectural'){virarVidro(m,1);continue;}
   if(n==='COUNTACH_Material.008'||n==='COUNTACH_Material.004'){virarVidro(m,1.4);continue;}
   if(n==='MAT_Water_Pool'){virarAgua(m,1.6,'agua');continue;}
   if(n==='R27_WaterCascade'){virarAgua(m,.35,'queda');m.side=THREE.DoubleSide;m.forceSinglePass=true;continue;}
   const a=AJUSTE[n];
   if(a){if(a.roughness)m.roughness=a.roughness;if(a.color)m.color.set(a.color);if(a.normal)m.normalScale.setScalar(a.normal);if(a.env)m.envMapIntensity=a.env;if(a.emissive)m.emissiveIntensity=a.emissive;}
   let tipo='';
   if(n==='MAT_Wood_Freijo'){tipo='madeira';m.roughness=.62;}
   else if(/Foliage|Leaf_|OliveDark|OliveSilver|OliveMid/.test(n)){tipo='folha';if(/Foliage/.test(n))m.color.set(0xeaf5c8);}
   casaMaterial(m,tipo);
  }
 });
}

export async function carregarLuz({renderer,pmrem}){
 const carregador=new THREE.TextureLoader();
 const [n,sala,suites]=await Promise.all([carregador.loadAsync(BASE+'agua-n.webp'),...['sonda-sala','sonda-suites'].map(s=>carregador.loadAsync(BASE+s+'.webp').catch(()=>null))]);
 n.wrapS=n.wrapT=THREE.RepeatWrapping;n.anisotropy=8;uniforms.casaAguaN.value=n;
 const vazio=new THREE.DataTexture(new Uint8Array([90,80,70,255]),1,1);vazio.needsUpdate=true;
 uniforms.casaSonda.value=vazio;
 if(sala&&suites){
  uniforms.casaSonda.value=atlasDeSondas(renderer,[sala,suites].map(t=>{const alvo=sondaPMREM(renderer,pmrem,t);t.dispose();return alvo;}));
  uniforms.casaSondaLigada.value=1;
 }
}
// A sonda é guardada em WebP 8 bits (raiz de x/8) e volta a HDR aqui.
export const SONDA_ESCALA=8;
function sondaPMREM(renderer,pmrem,textura){
 textura.colorSpace=THREE.NoColorSpace;textura.mapping=THREE.EquirectangularReflectionMapping;textura.wrapS=THREE.RepeatWrapping;
 const cena=new THREE.Scene();
 const esfera=new THREE.Mesh(new THREE.SphereGeometry(10,64,32),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{t:{value:textura}},
  vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
  fragmentShader:`uniform sampler2D t;varying vec3 d;void main(){vec3 n=normalize(d);vec2 u=vec2(atan(n.z,n.x)*0.15915494+.5,asin(clamp(n.y,-1.0,1.0))*0.31830989+.5);vec3 c=textureLod(t,u,0.0).rgb;gl_FragColor=vec4(c*c*${SONDA_ESCALA.toFixed(1)},1.0);}`}));
 textura.generateMipmaps=false;textura.minFilter=THREE.LinearFilter;
 cena.add(esfera);const alvo=pmrem.fromScene(cena,0,.1,100);esfera.geometry.dispose();esfera.material.dispose();return alvo;
}
// 2 colunas (sala, suítes) x 5 linhas (rugosidade 0 a 1), 256 px com margem de 4.
export function atlasDeSondas(renderer,alvos){
 const alvo=new THREE.WebGLRenderTarget(512,1280,{type:THREE.HalfFloatType,depthBuffer:false,generateMipmaps:false});
 const altura=alvos[0].height,mip=Math.log2(altura)-2;
 const material=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,
  defines:{ENVMAP_TYPE_CUBE_UV:'',CUBEUV_TEXEL_WIDTH:(1/(3*Math.max(2**mip,112))).toFixed(10),CUBEUV_TEXEL_HEIGHT:(1/altura).toFixed(10),CUBEUV_MAX_MIP:mip.toFixed(1)},
  uniforms:{fonte:{value:null},rug:{value:0}},
  vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.0,1.0);}',
  fragmentShader:`uniform sampler2D fonte;uniform float rug;varying vec2 u;
#include <cube_uv_reflection_fragment>
void main(){
 vec2 o=(u-${(4/256).toFixed(6)})/${(1-2*4/256).toFixed(6)}*2.0-1.0;
 if(abs(o.x)>1.0)o=vec2(sign(o.x)*2.0-o.x,-o.y);
 if(abs(o.y)>1.0)o=vec2(-o.x,sign(o.y)*2.0-o.y);
 vec3 d=vec3(o.x,1.0-abs(o.x)-abs(o.y),o.y);
 if(d.y<0.0)d.xz=(1.0-abs(d.zx))*vec2(d.x>=0.0?1.0:-1.0,d.z>=0.0?1.0:-1.0);
 gl_FragColor=vec4(textureCubeUV(fonte,normalize(d),rug).rgb,1.0);
}`});
 const quadro=new THREE.Mesh(new THREE.PlaneGeometry(2,2),material);quadro.frustumCulled=false;
 const camera=new THREE.OrthographicCamera(-1,1,1,-1,0,1),antes=renderer.getRenderTarget(),limpa=renderer.autoClear;
 renderer.autoClear=false;
 for(let c=0;c<2;c++)for(let l=0;l<5;l++){
  material.uniforms.fonte.value=alvos[c].texture;material.uniforms.rug.value=l/4;
  alvo.viewport.set(c*256,l*256,256,256);renderer.setRenderTarget(alvo);renderer.render(quadro,camera);
 }
 renderer.autoClear=limpa;renderer.setRenderTarget(antes);
 quadro.geometry.dispose();material.dispose();for(const a of alvos)a.dispose();return alvo.texture;
}

// Sol: o enquadramento agora segue a casa (baixo e largo), então a mesma
// textura de sombra ganha cerca de quatro vezes mais definição vertical.
export function ajustarSol(sun,scene){
 const alvo=new THREE.Vector3(3,3,1),dir=new THREE.Vector3(-65,20,-48).normalize();
 sun.position.copy(alvo).addScaledVector(dir,90);sun.target.position.copy(alvo);scene.add(sun.target);sun.target.updateMatrixWorld();
 sun.shadow.mapSize.set(3072,2048);Object.assign(sun.shadow.camera,{left:-44,right:44,top:17,bottom:-17,near:5,far:180});
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.06;sun.shadow.bias=-.0006;sun.shadow.radius=2.2;
}
