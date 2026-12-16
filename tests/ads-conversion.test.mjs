import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { webcrypto } from 'node:crypto';
const code = readFileSync('assets/ms-google-ads-conversion.js','utf8');
function load(pathname, sessionStorage) {
  const window = { sessionStorage };
  vm.runInNewContext(code, {window, location:{pathname, hostname:'mensagemstudio.shop'},
    document:{querySelector:()=>true}, crypto:webcrypto, TextEncoder});
  return window;
}
test('preview cannot initialize Ads even via the production script',()=>{
  assert.equal(load('/wix-preview/servicos/').dataLayer,undefined);
});
test('one Ads conversion per registered protocol without leaking the protocol',async()=>{
  const w=load('/servicos/');
  const protocol='MS-'+'A'.repeat(32);
  for(const key of [undefined, 'invalid', protocol, protocol]) await w.MSGoogleAds.trackSavedQuote(key);
  const hits=w.dataLayer.filter(e=>e[1]==='conversion');
  assert.equal(hits.length,1);
  assert.match(hits[0][2].transaction_id,/^[0-9a-f]{64}$/);
  assert(!JSON.stringify(hits).includes(protocol));
});
test('campaign survives internal navigation without exposing the ad click ID',()=>{
  const data = new Map();
  const context = {window:{}, URLSearchParams,
    location:{hostname:'mensagemstudio.shop',pathname:'/',search:'?gclid=secret&utm_campaign=video'},
    sessionStorage:{getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)},
    document:{querySelector:()=>true}};
  const config=readFileSync('analytics-config.js','utf8');
  vm.runInNewContext(config,context);
  context.location={...context.location,pathname:'/servicos/',search:''};
  context.window={};
  vm.runInNewContext(config,context);
  assert.deepEqual({...context.window.MSQuoteCampaign},{utm_campaign:'video',utm_medium:'cpc',utm_source:'google'});
});

test('saved conversion survives reload without storing any protocol or blocking a different quote',async()=>{
  const data = new Map();
  const storage = {getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
  const protocol='MS-'+'B'.repeat(32);
  const first=load('/servicos/',storage);
  await Promise.all([first.MSGoogleAds.trackSavedQuote(protocol),first.MSGoogleAds.trackSavedQuote(protocol)]);
  assert.equal(first.dataLayer.filter(e=>e[1]==='conversion').length,1);
  assert(!JSON.stringify([...data]).includes(protocol));
  const next=load('/servicos/',storage);
  await next.MSGoogleAds.trackSavedQuote(protocol);
  assert.equal(next.dataLayer.filter(e=>e[1]==='conversion').length,0);
  await next.MSGoogleAds.trackSavedQuote('MS-'+'A'.repeat(32));
  assert.equal(next.dataLayer.filter(e=>e[1]==='conversion').length,1);
});
test('direct links emit only one GA4 click with known placement and no recipient or free text',()=>{
  const clicks=[], hits=[];
  const context={window:{gtag:(...args)=>hits.push(args)},URL,URLSearchParams,
    location:{hostname:'mensagemstudio.shop',pathname:'/video-ia/comerciais-com-ia/',search:''},
    document:{querySelector:()=>true,addEventListener:(type,fn)=>{if(type==='click')clicks.push(fn)}}};
  const config=readFileSync('analytics-config.js','utf8');
  vm.runInNewContext(config,context);
  vm.runInNewContext(config,context);
  const link={href:'https://wa.me/551234567?text=private',dataset:{ctaType:'primary'},closest:()=>null};
  for(const click of clicks) click({target:{closest:()=>link}});
  assert.equal(hits.length,1);
  assert.equal(hits[0][1],'whatsapp_click');
  assert.equal(hits[0][2].source,'comerciais_ia');
  assert.equal(hits[0][2].cta_type,'primary');
  assert.doesNotMatch(JSON.stringify(hits),/551234567|private|conversion|AW-/);
  link.href='https://notwhatsapp.com/';
  for(const click of clicks) click({target:{closest:()=>link}});
  assert.equal(hits.length,1);
});
