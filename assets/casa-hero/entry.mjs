// Mobile shows the same camera journey as a cinematic, without creating WebGL
// or downloading the interactive environment and character.
const loadCinematic=()=>import('./mobile-tour.mjs?v=20261017-house-navigation-v1');
const cinematic=matchMedia('(max-width:760px), (pointer:coarse)').matches;
try{
 if(cinematic)await loadCinematic();
 else{
  try{await import('./viewer.mjs?v=20261017-house-navigation-v1');}
  catch(error){
   // Keep the interactive house whenever the browser can render WebGL.
   // If the renderer cannot start, continue with the existing cinematic.
   if(!/Error creating WebGL context/i.test(String(error?.message||error)))throw error;
   await loadCinematic();
  }
 }
}catch(error){
 if(typeof window.__reportCasaEntryError==='function')window.__reportCasaEntryError(error);
 else{
  window.__loadError=String(error?.message||error||'Não foi possível carregar o ambiente.');
  window.__visualReady=false;window.__ready=false;
  if(parent!==window&&new URLSearchParams(location.search).get('embed')==='hero4')parent.postMessage({type:'MS_CASA_HERO_ERROR',message:window.__loadError},location.origin);
 }
 console.error(error);
}
