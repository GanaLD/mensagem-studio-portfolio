import * as THREE from 'three';

// Os dois livros abrem de verdade: a capa gira na dobradiça e mostra uma página.
// As páginas são desenhadas aqui; não reproduzem páginas das edições originais.
const PI=Math.PI,TAU=PI*2;
const TINTA='#2b2118',SERIFA='Georgia,"Times New Roman",serif';

function papel(razao){
 const c=document.createElement('canvas');c.height=1024;c.width=Math.round(1024*razao);const x=c.getContext('2d'),W=c.width,H=c.height;
 x.fillStyle='#f3ead6';x.fillRect(0,0,W,H);
 const d=x.createLinearGradient(0,0,W,0);d.addColorStop(0,'rgba(70,48,22,.42)');d.addColorStop(.07,'rgba(70,48,22,.13)');d.addColorStop(.2,'rgba(70,48,22,0)');d.addColorStop(1,'rgba(120,88,44,.10)');x.fillStyle=d;x.fillRect(0,0,W,H);
 x.textAlign='center';x.textBaseline='alphabetic';return{c,x,W,H};
}
const linhas=(x,l,cx,y,passo)=>l.forEach((t,i)=>x.fillText(t,cx,y+i*passo));

function paginaJung(razao){
 const{c,x,W,H}=papel(razao),cx=W*.53,cy=H*.39,R=W*.355;
 x.strokeStyle='#8d2a1e';x.lineWidth=4;x.strokeRect(W*.11,H*.055,W*.84,H*.89);x.lineWidth=1.5;x.strokeRect(W*.125,H*.065,W*.81,H*.87);
 const disco=(r,f,s,l=3)=>{x.beginPath();x.arc(cx,cy,r,0,TAU);if(f){x.fillStyle=f;x.fill();}if(s){x.strokeStyle=s;x.lineWidth=l;x.stroke();}};
 disco(R,'#132348','#c99a2e',7);disco(R*.93,null,'#c99a2e',2);
 const petala=(n,r0,r1,larg,cor,giro=0)=>{for(let i=0;i<n;i++){x.save();x.translate(cx,cy);x.rotate(i/n*TAU+giro);x.beginPath();x.moveTo(0,-r0);x.quadraticCurveTo(larg,-(r0+r1)/2,0,-r1);x.quadraticCurveTo(-larg,-(r0+r1)/2,0,-r0);x.fillStyle=cor;x.fill();x.strokeStyle='#f0d79a';x.lineWidth=2;x.stroke();x.restore();}};
 petala(16,R*.50,R*.90,R*.15,'#a8321f');petala(16,R*.56,R*.90,R*.07,'#e0a92f',TAU/32);
 disco(R*.55,'#e9d9ae','#c99a2e',5);petala(8,R*.16,R*.52,R*.17,'#164dda');petala(8,R*.16,R*.52,R*.10,'#e0a92f',TAU/16);
 disco(R*.21,'#a8321f','#f0d79a',4);disco(R*.11,'#ffda27','#132348',3);
 for(let i=0;i<32;i++){const a=i/32*TAU;x.beginPath();x.arc(cx+Math.cos(a)*R*.965,cy+Math.sin(a)*R*.965,3.4,0,TAU);x.fillStyle='#ffda27';x.fill();}
 x.fillStyle=TINTA;x.font=`italic ${W*.057}px ${SERIFA}`;linhas(x,['“Quem olha para fora sonha;','quem olha para dentro desperta.”'],cx,H*.755,W*.083);
 x.font=`${W*.033}px ${SERIFA}`;x.fillStyle='#8d2a1e';linhas(x,['C. G. Jung','carta a Fanny Bowditch, 1916'],cx,H*.873,W*.046);return c;
}
function paginaCampbell(razao){
 const{c,x,W,H}=papel(razao),cx=W*.53,cy=H*.52,R=W*.30;
 x.fillStyle='#132348';x.font=`bold ${W*.066}px ${SERIFA}`;x.fillText('A jornada do herói',cx,H*.13);x.fillStyle='#164dda';x.fillRect(cx-W*.07,H*.155,W*.14,4);
 x.lineWidth=W*.028;[['#164dda',-PI/2,PI/6],['#e0a92f',PI/6,PI*5/6],['#a8321f',PI*5/6,PI*1.5]].forEach(([k,a,b])=>{x.strokeStyle=k;x.beginPath();x.arc(cx,cy,R,a+.07,b-.07);x.stroke();});
 for(let i=0;i<12;i++){const a=-PI/2+i/12*TAU;x.beginPath();x.arc(cx+Math.cos(a)*R,cy+Math.sin(a)*R,W*.021,0,TAU);x.fillStyle='#f3ead6';x.fill();x.strokeStyle='#132348';x.lineWidth=4;x.stroke();}
 x.setLineDash([9,9]);x.strokeStyle='#13234877';x.lineWidth=3;x.beginPath();x.moveTo(cx-R*1.35,cy);x.lineTo(cx+R*1.35,cy);x.stroke();x.setLineDash([]);
 x.fillStyle=TINTA;x.font=`italic ${W*.042}px ${SERIFA}`;x.fillText('mundo conhecido',cx,cy-W*.055);x.fillText('mundo desconhecido',cx,cy+W*.083);
 x.font=`bold ${W*.047}px ${SERIFA}`;[['Partida','#164dda',.24],['Iniciação','#a47412',.53],['Retorno','#a8321f',.82]].forEach(([t,k,p])=>{x.fillStyle=k;x.fillText(t,W*p,H*.80);});
 x.fillStyle='#132348';x.font=`${W*.034}px ${SERIFA}`;linhas(x,['Os três atos do monomito','de Joseph Campbell'],cx,H*.885,W*.048);return c;
}

// Papel de guarda com o padrão de escamas dos livros encadernados à mão.
function guardaCanvas([fundo,traco]){const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.fillStyle=fundo;x.fillRect(0,0,128,128);x.strokeStyle=traco;x.lineWidth=3;
 for(const[cx,cy]of[[0,0],[128,0],[64,64],[0,128],[128,128]])for(const r of[62,44,26,8]){x.fillStyle=fundo;x.beginPath();x.arc(cx,cy,r,0,TAU);x.fill();x.stroke();}return c;}

export function prepararLivro(raiz,qual){
 raiz.updateMatrixWorld(true);const m={};raiz.traverse(o=>{if(!o.isMesh)return;for(const k of['FRONT_BOARD','FRONT_UV','BACK_UV','PAGE_BLOCK','SPINE'])if(o.name.includes(k))m[k]=o;});
 // A arte da capa ficava a um centésimo de milímetro da tampa e as duas disputavam
 // o mesmo pixel; por isso surgiam as manchas. Aqui ela ganha uma folga real.
 const frente=m.FRONT_UV;frente.material=frente.material.clone();frente.material.side=THREE.FrontSide;frente.material.polygonOffset=true;frente.material.polygonOffsetFactor=-2;frente.material.polygonOffsetUnits=-4;frente.position.y+=.0007;frente.castShadow=false;
 if(m.BACK_UV)m.BACK_UV.visible=false;if(m.SPINE)m.SPINE.position.z+=.0006;
 raiz.updateMatrixWorld(true);const inv=raiz.matrixWorld.clone().invert(),caixa=o=>{o.geometry.computeBoundingBox();return o.geometry.boundingBox.clone().applyMatrix4(inv.clone().multiply(o.matrixWorld));};
 const capa=caixa(m.FRONT_BOARD),miolo=caixa(m.PAGE_BLOCK);
 const eixo=new THREE.Group();eixo.name='CASA_Dobradica';eixo.position.set(0,capa.min.y,capa.max.z);raiz.add(eixo);eixo.updateMatrixWorld(true);eixo.attach(m.FRONT_BOARD);eixo.attach(frente);
 const folha=(x0,x1,z0,z1,y,cima)=>{const g=new THREE.BufferGeometry(),a=[[x1,y,z1,0,0],[x1,y,z0,1,0],[x0,y,z0,1,1],[x0,y,z1,0,1]],i=cima?[0,1,2,0,2,3]:[0,2,1,0,3,2];g.setAttribute('position',new THREE.Float32BufferAttribute(a.flatMap(p=>p.slice(0,3)),3));g.setAttribute('uv',new THREE.Float32BufferAttribute(a.flatMap(p=>p.slice(3)),2));g.setAttribute('normal',new THREE.Float32BufferAttribute(a.flatMap(()=>[0,cima?1:-1,0]),3));g.setIndex(i);return g;};
 // Página visível, com o texto correndo da lombada para fora.
 const larg=miolo.max.z-miolo.min.z,alt=miolo.max.x-miolo.min.x,t=new THREE.CanvasTexture((qual==='jung'?paginaJung:paginaCampbell)(larg/alt));t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;
 const pagina=new THREE.Mesh(folha(miolo.min.x,miolo.max.x,miolo.min.z,miolo.max.z,miolo.max.y+.0005,true),new THREE.MeshStandardMaterial({name:'CASA_Pagina_Book',map:t,roughness:.92}));pagina.receiveShadow=true;pagina.name='CASA_Pagina_'+qual;pagina.visible=false;raiz.add(pagina);
 // Guarda: o papel colado do lado de dentro da capa.
 const g=folha(capa.min.x+.006,capa.max.x-.006,capa.min.z+.006-capa.max.z,-.004,-.0006,false),cor=qual==='jung'?['#5a1712','#8f4a2c']:['#132348','#3a5597'];const tg=new THREE.CanvasTexture(guardaCanvas(cor));tg.colorSpace=THREE.SRGBColorSpace;tg.wrapS=tg.wrapT=THREE.RepeatWrapping;tg.repeat.set(5,7);tg.anisotropy=8;
 const guarda=new THREE.Mesh(g,new THREE.MeshStandardMaterial({name:'CASA_Guarda_Book',map:tg,roughness:.95}));guarda.name='CASA_Guarda_'+qual;guarda.receiveShadow=true;guarda.visible=false;eixo.add(guarda);
 return v=>{const s=Math.min(1,Math.max(0,(v-.5)/.48)),a=s*s*(3-2*s);eixo.rotation.x=2.72*a;pagina.visible=guarda.visible=a>0;};
}
