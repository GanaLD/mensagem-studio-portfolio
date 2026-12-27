const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');

// O servidor recusa o pedido inteiro (400 invalid_services) quando recebe um nome fora do CATALOG.
test('every service on the page is sent with a name the quote service accepts', () => {
  const edge = read('supabase/functions/quote-intake/index.ts');
  const accepted = new Map([...edge.match(/const CATALOG[^{]*\{([\s\S]*?)\n\};/)[1].matchAll(/"([^"]+)": "([^"]+)"/g)].map(m => [m[1], m[2]]));
  const client = read('assets/quote-intake.js');
  const names = Object.fromEntries([...client.match(/INTAKE_NAMES = \{([\s\S]*?)\};/)[1].matchAll(/"([^"]+)": "([^"]+)"/g)].map(m => [m[1], m[2]]));
  const services = [...read('servicos/index.html').match(/const SERVICES=\[([\s\S]*?)\n\];/)[1].matchAll(/\['([^']+)','([^']+)',\d+/g)];
  assert.equal(services.length, 39);
  for (const [, category, name] of services) {
    assert.equal(accepted.get(names[name] || name), category, 'Catalog mismatch for ' + name);
  }
});
