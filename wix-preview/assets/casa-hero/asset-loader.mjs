export const ASSET_VERSION='20261014-http-parallel-v3';
export function versionedAssetURL(url){const absolute=new URL(url,location.href);absolute.searchParams.set('v',ASSET_VERSION);return absolute.href;}

async function digest(buffer){
 if(!globalThis.crypto?.subtle)throw Error('A entrega do ambiente precisa de HTTPS ou do servidor local.');
 return [...new Uint8Array(await crypto.subtle.digest('SHA-256',buffer))].map(value=>value.toString(16).padStart(2,'0')).join('');
}

// The local review uses the canonical complete GLB. A published preview may
// opt into byte-identical transport parts through its HTML metadata only.
export async function loadHouseAsset(loader,{url='./CASA_HERO.glb',onProgress,manifestURL=document.querySelector('meta[name="casa-asset-manifest"]')?.content}={}){
 if(!manifestURL)return loader.loadAsync(versionedAssetURL(url),onProgress);
 const manifestAbsolute=new URL(versionedAssetURL(manifestURL)),response=await fetch(manifestAbsolute,{cache:'force-cache',signal:AbortSignal.timeout(30000),priority:'high'});
 if(!response.ok)throw Error('Manifesto do ambiente indisponível: '+response.status);
 const manifest=await response.json();
 if(manifest.version===2){
  if(manifest.asset!=='CASA_HERO.glb'||!Number.isSafeInteger(manifest.bytes)||manifest.bytes<28||manifest.bytes>512*1024*1024||!/^[a-f0-9]{64}$/.test(manifest.sha256)||typeof manifest.url!=='string')throw Error('Manifesto do ambiente inválido.');
  const assetURL=new URL(manifest.url,manifestAbsolute);if(assetURL.origin!==manifestAbsolute.origin)throw Error('O ambiente deve pertencer à mesma entrega.');
  assetURL.searchParams.set('v',ASSET_VERSION);assetURL.searchParams.set('sha',manifest.sha256);
  const asset=await fetch(assetURL,{cache:'force-cache'});if(!asset.ok)throw Error('Ambiente indisponível: '+asset.status);
  const reader=asset.body?.getReader(),bytes=new Uint8Array(manifest.bytes);let loaded=0,lastPercent=-1;
  const progress=()=>{const percent=Math.floor(loaded/manifest.bytes*100);if(percent!==lastPercent){lastPercent=percent;onProgress?.({loaded,total:manifest.bytes,lengthComputable:true});}};
  if(reader){while(true){const {done,value}=await reader.read();if(done)break;if(loaded+value.byteLength>bytes.byteLength)throw Error('Ambiente maior que o tamanho declarado.');bytes.set(value,loaded);loaded+=value.byteLength;progress();}}
  else{const buffer=new Uint8Array(await asset.arrayBuffer());if(buffer.byteLength!==manifest.bytes)throw Error('Tamanho do ambiente divergente.');bytes.set(buffer);loaded=buffer.byteLength;progress();}
  if(loaded!==manifest.bytes||await digest(bytes)!==manifest.sha256)throw Error('Integridade do ambiente divergente.');
  window.__houseAssetProof={transport:'single',asset:manifest.asset,bytes:loaded,sha256:manifest.sha256,verified:true,quality:manifest.quality};
  return loader.parseAsync(bytes.buffer,new URL('.',manifestAbsolute).href);
 }
 if(manifest.version!==1||manifest.asset!=='CASA_HERO.glb'||!Number.isSafeInteger(manifest.bytes)||manifest.bytes<28||manifest.bytes>512*1024*1024||!Array.isArray(manifest.parts)||!manifest.parts.length||!/^[a-f0-9]{64}$/.test(manifest.sha256))throw Error('Manifesto do ambiente inválido.');
 let cursor=0;const partURLs=[],gzipURLs=[];
 for(const part of manifest.parts){
  if(!part||part.offset!==cursor||!Number.isSafeInteger(part.bytes)||part.bytes<1||part.bytes>manifest.bytes-cursor||typeof part.url!=='string'||!part.url||!/^[a-f0-9]{64}$/.test(part.sha256))throw Error('Partes do ambiente inválidas.');
  const partURL=new URL(part.url,manifestAbsolute);if(partURL.origin!==manifestAbsolute.origin)throw Error('A parte do ambiente deve pertencer à mesma entrega.');partURL.searchParams.set('sha',part.sha256);partURLs.push(partURL);
  if(part.gzip!==undefined){
   const gzip=part.gzip;if(!gzip||typeof gzip.url!=='string'||!gzip.url||!Number.isSafeInteger(gzip.bytes)||gzip.bytes<1||gzip.bytes>=part.bytes||!/^[a-f0-9]{64}$/.test(gzip.sha256))throw Error('Compressão da parte do ambiente inválida.');
   const gzipURL=new URL(gzip.url,manifestAbsolute);if(gzipURL.origin!==manifestAbsolute.origin)throw Error('A parte comprimida deve pertencer à mesma entrega.');gzipURL.searchParams.set('sha',gzip.sha256);gzipURLs.push(gzipURL);
  }else gzipURLs.push(null);
  cursor+=part.bytes;
 }
 if(cursor!==manifest.bytes)throw Error('Tamanho total do ambiente divergente.');
 const assembled=new Uint8Array(manifest.bytes),partProgress=new Uint32Array(manifest.parts.length),abort=new AbortController();let lastPercent=-1,nextPart=0,encodedBytes=0,gzipParts=0;
 const progress=loaded=>{const percent=Math.floor(loaded/manifest.bytes*100);if(percent!==lastPercent){lastPercent=percent;onProgress?.({loaded,total:manifest.bytes,lengthComputable:true});}};
 const reportProgress=(index,loaded)=>{partProgress[index]=Math.max(partProgress[index],loaded);progress(partProgress.reduce((total,value)=>total+value,0));};
 const idleLimit=25000, retryLimit=3;
 function streamGuard(parent){
  const request=new AbortController();let timer=0;
  const stop=()=>request.abort(parent.reason);
  if(parent.aborted)stop();else parent.addEventListener('abort',stop,{once:true});
  const arm=()=>{clearTimeout(timer);timer=setTimeout(()=>request.abort(new DOMException('Sem tráfego nesta parte do ambiente','TimeoutError')),idleLimit);};
  return {signal:request.signal,arm,close(){clearTimeout(timer);parent.removeEventListener('abort',stop);}};
 }
 async function loadPart(index){
  const part=manifest.parts[index],bytes=assembled.subarray(part.offset,part.offset+part.bytes);
  let loaded=0,lastFailure;
  for(let attempt=0;attempt<retryLimit;attempt++){
   if(abort.signal.aborted)throw abort.signal.reason;
   const guard=streamGuard(abort.signal);
   const useGzip=attempt===0&&!!gzipURLs[index]&&typeof globalThis.DecompressionStream==='function';
   let reader,completeStream=false,encodedLoaded=0;
   try{
    const resumed=loaded>0&&!useGzip;
    const headers=resumed?{Range:`bytes=${loaded}-${part.bytes-1}`}:{};
    guard.arm();
    const result=await fetch(useGzip?gzipURLs[index]:partURLs[index],{cache:attempt?'reload':'force-cache',signal:guard.signal,priority:'high',headers});
    if(!result.ok)throw Error('Parte do ambiente indisponível: '+part.url);
    if(resumed&&result.status===206){
     const expected=`bytes ${loaded}-${part.bytes-1}/${part.bytes}`;
     if(result.headers.get('Content-Range')!==expected){loaded=0;throw Error('A retomada recebeu um intervalo divergente.');}
    }else if(resumed){loaded=0;}
    let body=result.body;
    if(useGzip){
     if(!body)throw Error('A leitura comprimida precisa de transporte em fluxo.');
     body=body.pipeThrough(new TransformStream({transform(chunk,controller){encodedLoaded+=chunk.byteLength;if(encodedLoaded>part.gzip.bytes)throw Error('Parte comprimida maior que o tamanho declarado.');controller.enqueue(chunk);}})).pipeThrough(new DecompressionStream('gzip'));
    }
    reader=body?.getReader();
    if(reader){
     // A valid response must reach EOF. Canceling the exact-length stream early
     // can mark a good request as aborted and prevent HTTP cache reuse.
     while(true){
      guard.arm();
      const {done,value}=await reader.read();if(done){completeStream=true;break;}
      if(value.byteLength>bytes.byteLength-loaded){loaded=0;throw Error('Parte maior que o tamanho declarado.');}
      bytes.set(value,loaded);loaded+=value.byteLength;reportProgress(index,loaded);
     }
    }else{
     guard.arm();
     const data=new Uint8Array(await result.arrayBuffer());
     if(data.byteLength!==bytes.byteLength-loaded)throw Error('Parte com tamanho divergente.');
     bytes.set(data,loaded);loaded+=data.byteLength;reportProgress(index,loaded);
    }
    if(useGzip&&encodedLoaded!==part.gzip.bytes)throw Error('Tamanho comprimido da parte divergente.');
    if(loaded!==part.bytes)throw Error('Transferência incompleta.');
    if(await digest(bytes)!==part.sha256){loaded=0;throw Error('Integridade da parte do ambiente divergente: '+part.url);}
    encodedBytes+=useGzip?encodedLoaded:loaded;if(useGzip)gzipParts++;
    return;
   }catch(error){
    lastFailure=error;
    if(useGzip||loaded>=part.bytes)loaded=0;
    if(abort.signal.aborted)throw abort.signal.reason;
    if(attempt+1<retryLimit){
     const sum=partProgress.reduce((total,value)=>total+value,0);
     onProgress?.({loaded:sum,total:manifest.bytes,lengthComputable:true,retrying:true});
    }
   }finally{
    guard.close();
    if(reader){if(!completeStream){try{await reader.cancel();}catch{}}reader.releaseLock?.();}
   }
  }
  throw Error(`Não foi possível transferir a parte ${index+1} após novas tentativas.`,{cause:lastFailure});
 }
 // The scene is loaded only when approached. Independent streams can advance
 // even when one response is slow, without changing the verified model bytes.
 const connection=navigator.connection?.effectiveType||'';
 const concurrency=Math.min(connection.endsWith('2g')?2:4,manifest.parts.length);
 async function pump(){while(nextPart<manifest.parts.length){const index=nextPart++;await loadPart(index);}}
 try{await Promise.all(Array.from({length:concurrency},pump));}catch(error){abort.abort();throw error;}
 const sha256=await digest(assembled);if(sha256!==manifest.sha256)throw Error('Integridade do modelo reconstruído divergente.');
 window.__houseAssetProof={transport:'multipart',asset:manifest.asset,bytes:assembled.byteLength,sha256,parts:manifest.parts.length,verified:true,encodedBytes,gzipParts,concurrency};
 return loader.parseAsync(assembled.buffer,new URL('.',manifestAbsolute).href);
}
