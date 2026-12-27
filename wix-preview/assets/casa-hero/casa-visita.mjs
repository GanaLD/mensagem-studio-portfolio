import * as THREE from 'three';
import {uniforms} from './casa-melhorias.mjs?v=20261227-casa-jornada';

// Legenda das obras e livros, contador de descobertas e anoitecer.
// Só aparece no modo de exploração; o percurso guiado pelo scroll não muda.
export const TOTAL_DESCOBERTAS=30;
const calmo=matchMedia('(prefers-reduced-motion:reduce)').matches;
const COR=c=>new THREE.Color(c);

export function criarVisita({renderer,scene,sun,hemisferio,ceu,pmrem,led=[],marcarSombra,marcarMovimento}){
 const el=id=>document.getElementById(id),ui={legenda:el('casaLegenda'),titulo:el('casaTitulo'),sub:el('casaSub'),texto:el('casaTexto'),fechar:el('casaFechar'),conta:el('casaDescobertas'),numero:el('casaNumero'),barra:el('casaBarra'),jornada:el('jornadaNumero'),jornadaBarra:el('jornadaBarra'),pista:el('jornadaPista'),luz:el('casaLuz')};
 const achados=new Set();let tempoLegenda=0,ativo=false,v=0,alvo=0,ambienteNoite=null;
 const ambienteDia=scene.environment;
 const dia={sol:sun.intensity,corSol:sun.color.clone(),hem:hemisferio.intensity,corHem:hemisferio.color.clone(),chaoHem:hemisferio.groundColor.clone(),amb:scene.environmentIntensity,nevoa:scene.fog.color.clone(),zenith:ceu.zenith.value.clone(),horizon:ceu.horizon.value.clone(),warm:ceu.warm.value.clone(),led:led.map(m=>m.emissiveIntensity)};
 const noite={sol:.42,corSol:COR(0x9db8ff),hem:.32,corHem:COR(0x7f97d8),chaoHem:COR(0x2a2a38),amb:1.0,nevoa:COR(0x232a4a),zenith:COR(0x0b1533),horizon:COR(0x4a4468),warm:COR(0x8a6a86)};

 function fecharLegenda(){ui.legenda.hidden=true;tempoLegenda=0;}
 function aviso({titulo,sub='',texto=''}){ui.titulo.textContent=titulo;ui.sub.textContent=sub;ui.texto.textContent=texto;ui.legenda.hidden=false;tempoLegenda=9;}
 ui.fechar.onclick=fecharLegenda;
 function descobrir(id){
  if(achados.has(id))return;achados.add(id);
  const n=achados.size;ui.numero.textContent=`${n}/${TOTAL_DESCOBERTAS}`;ui.barra.style.transform=`scaleX(${n/TOTAL_DESCOBERTAS})`;
  if(n===TOTAL_DESCOBERTAS)aviso({titulo:'Casa completa',sub:`${n} de ${TOTAL_DESCOBERTAS} descobertas`,texto:'Você conheceu cada canto da casa. Agora escolha uma poltrona e fique à vontade.'});
 }
 function jornada(n,total,pista){ui.jornada.textContent=`${n}/${total}`;ui.jornadaBarra.style.transform=`scaleX(${n/total})`;ui.pista.textContent=pista;}
 function prepararNoite(){
  if(ambienteNoite)return;const c=new THREE.Scene(),m=ceu.malha.clone();c.add(m);
  const guarda=ceu.noite.value;aplicarCeu(1);ambienteNoite=pmrem.fromScene(c,.035,.1,2500).texture;aplicarCeu(guarda);
 }
 function aplicarCeu(k){for(const n of['zenith','horizon','warm'])ceu[n].value.lerpColors(dia[n],noite[n],k);ceu.noite.value=k;}
 function aplicar(){
  const k=v*v*(3-2*v),L=THREE.MathUtils.lerp;
  aplicarCeu(k);sun.intensity=L(dia.sol,noite.sol,k);sun.color.lerpColors(dia.corSol,noite.corSol,k);
  hemisferio.intensity=L(dia.hem,noite.hem,k);hemisferio.color.lerpColors(dia.corHem,noite.corHem,k);hemisferio.groundColor.lerpColors(dia.chaoHem,noite.chaoHem,k);
  scene.fog.color.lerpColors(dia.nevoa,noite.nevoa,k);scene.background?.lerpColors?.(dia.nevoa,noite.nevoa,k);
  scene.environment=k>.5&&ambienteNoite?ambienteNoite:ambienteDia;scene.environmentIntensity=k>.5&&ambienteNoite?L(.5,noite.amb,(k-.5)*2):L(dia.amb,.14,k*2);
  led.forEach((m,i)=>{m.emissiveIntensity=dia.led[i]*(1+1.3*k);});uniforms.casaNoite.value=k;
 }
 function anoitecer(ligar=!alvo,{imediato=false}={}){
  if(ligar)prepararNoite();alvo=ligar?1:0;ui.luz.setAttribute('aria-pressed',String(!!alvo));ui.luz.textContent=alvo?'Voltar ao pôr do sol':'Ver a casa à noite';
  if(imediato||calmo){v=alvo;aplicar();}marcarSombra();
 }
 ui.luz.onclick=()=>{anoitecer();descobrir('noite');ui.luz.blur();};

 function atualizar(dt,explorando){
  if(explorando!==ativo){ativo=explorando;document.body.dataset.visita=ativo?'1':'0';if(!ativo){fecharLegenda();if(alvo||v)anoitecer(false,{imediato:true});}}
  if(!calmo)uniforms.casaTempo.value+=Math.min(dt,.1);
  if(tempoLegenda>0){tempoLegenda-=Math.min(dt,.25);if(tempoLegenda<=0)fecharLegenda();}
  if(v!==alvo){const p=Math.min(dt,.1)/2.4;v=alvo>v?Math.min(alvo,v+p):Math.max(alvo,v-p);aplicar();marcarMovimento();}
 }
 return{aviso,descobrir,jornada,anoitecer,atualizar,achados,get noite(){return v;},fecharLegenda};
}
