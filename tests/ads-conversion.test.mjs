import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { webcrypto } from 'node:crypto';
const code = readFileSync('assets/ms-google-ads-conversion.js','utf8');
function load(pathname) {
  const window = {};
  vm.runInNewContext(code, {window, location:{pathname, hostname:'mensagemstudio.shop'},
    document:{querySelector:()=>true}, crypto:webcrypto, TextEncoder});
  return window;
}
test('preview cannot initialize Ads even via the production script',()=>{
  assert.equal(load('/wix-preview/servicos/').dataLayer,undefined);
});
test('one Ads handoff per registered protocol without leaking the protocol',async()=>{
  const w=load('/servicos/');
  const protocol='MS-'+'A'.repeat(32);
  for(const key of [undefined, 'invalid', protocol, protocol]) await w.MSGoogleAds.trackWhatsApp(key);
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
