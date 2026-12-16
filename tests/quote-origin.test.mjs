import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
const read = path => fs.readFileSync(new URL('../'+path,import.meta.url),'utf8');
const code = read('assets/quote-origin.js');
const html = read('servicos/index.html');
function origin(checked,search,hostname='mensagemstudio.shop'){
 const ctx={URLSearchParams, location:{hostname,pathname:'/servicos/',search},
   window:{MSQuoteCampaign:{utm_campaign:'video',utm_term:'excluded'}},
   document:{getElementById:()=>({checked})}};
 vm.runInNewContext(code,ctx);
 return ctx.window.MSQuoteAttribution?.();
}
test('private origin opt-in is separate, unchecked and loaded before submission',()=>{
 assert.match(html,/id="msAttributionConsent" type="checkbox">/);
 assert.ok(html.indexOf('/assets/quote-origin.js')<html.indexOf('/assets/quote-intake.js'));
 assert.equal(origin(false,'?gclid=123456789'),undefined);
 assert.equal(origin(true,'?gclid=123456789','example.org'),undefined);
});
test('only one valid click identifier and restricted fields survive',()=>{
 const a=origin(true,'?email=private&gclid=123456789&gbraid=abcdefgh&utm_source=name%40example.org');
 assert.deepEqual({...a},{consent:'quote-origin-v1',utm_campaign:'video',gclid:'123456789'});
 assert.equal(origin(true,'?gbraid=abcdefgh').gbraid,'abcdefgh');
 assert.equal(origin(true,'?wbraid=abcdefgh').wbraid,'abcdefgh');
});
