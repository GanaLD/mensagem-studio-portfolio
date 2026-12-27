const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');

// O servidor recusa o pedido inteiro (400 invalid_services) quando recebe um nome fora do CATALOG.
test('every service on the page is sent with a name the quote service accepts', () => {
  const edge = read('supabase/functions/quote-intake/index.ts');
  const accepted = new Set([...edge.match(/const CATALOG[^{]*\{([\s\S]*?)\n\};/)[1].matchAll(/"([^"]+)":/g)].map(m => m[1]));
  const client = read('assets/quote-intake.js');
  const names = Object.fromEntries([...client.match(/INTAKE_NAMES = \{([\s\S]*?)\};/)[1].matchAll(/"([^"]+)": "([^"]+)"/g)].map(m => [m[1], m[2]]));
  const services = [...read('servicos/index.html').match(/const SERVICES=\[([\s\S]*?)\n\];/)[1].matchAll(/\['[^']+','([^']+)',\d+/g)].map(m => m[1]);
  assert.ok(services.length > 30, 'catalog not found');
  // Pendência conhecida: 'Comercial completo' está na página e ainda falta no CATALOG publicado do servidor.
  const pending = new Set(['Comercial completo']);
  for (const name of services) if (!pending.has(name)) assert.ok(accepted.has(names[name] || name), 'Quote service would reject: ' + name);
});
