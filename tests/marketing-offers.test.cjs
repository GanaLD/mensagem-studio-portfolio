const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const web = read('servicos/index.html');
function schema(file) {
  const html = read(file);
  const match = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  assert.ok(match, 'Missing JSON-LD: ' + file);
  return JSON.parse(match[1])['@graph'];
}
const priceRows = [
  ['landing-pages/index.html', [200, 300]],
  ['video-ia/index.html', [50, 150, 200]],
  ['servicos/identidade-visual-branding/index.html', [250, 500]],
  ['servicos/modelagem-3d-produto/index.html', [100, 225, 400]],
  ['servicos/sites-html/index.html', [200, 300, 500]],
];

for (const [file, expected] of priceRows) {
  test(file + ': published offers match JSON-LD and remain indexable', () => {
    const graph = schema(file);
    const service = graph.find(item => item['@type'] === 'Service');
    assert.ok(service, 'Missing Service schema');
    const offers = (service.hasOfferCatalog || service.offers).itemListElement;
    assert.deepEqual(offers.map(offer => Number(offer.priceSpecification?.minPrice ?? offer.price)), expected);
    const html = read(file);
    assert.match(html, /rel="canonical" href="https:\/\/mensagemstudio\.shop\//);
    assert.match(html, /name="robots" content="index,follow/);
  });
}

const catalog = [
  ['Manual essencial', 250],
  ['Manual completo', 500],
  ['Modelo 3D de produto', 100],
  ['Produto + vídeo render animado', 225],
  ['Ambiente 3D + produto + render', 400],
  ['Landing Page Básica (1 página)', 200],
  ['Criação de sites', 300],
  ['Site completo + domínio e hospedagem', 500],
  ['Vídeo IA Start (5–8 segundos)', 50],
  ['Vídeo com IA (15 segundos ou mais)', 150],
];
test('catalog prices match the displayed offers and cart', () => {
  for (const [name, price] of catalog) {
    assert.ok(web.includes("'" + name + "'," + price), 'Missing catalog price: ' + name);
  }
  assert.match(web, /const PROMO_REFERENCE=/);
  assert.match(web, /cart=cart\.filter\(/);
  assert.match(web, /p:current\[2\]/);
});
test('web packages show the confirmed previous prices and retain the current starting prices', () => {
  for (const file of ['landing-pages/index.html', 'servicos/sites-html/index.html']) {
    const html = read(file);
    assert.match(html, /De: R\$\u00a0600,00<\/s><span class="discount-price">Por: a partir de R\$\u00a0200,00/);
    assert.match(html, /De: R\$\u00a0900,00<\/s><span class="discount-price">Por: a partir de R\$\u00a0300,00/);
    if (file.includes('sites-html')) assert.match(html, /De: R\$\u00a01\.500,00<\/s><span class="discount-price">Por: a partir de R\$\u00a0500,00/);
    assert.doesNotMatch(read(file), /Editor independente|até 3 seções/);
    assert.match(read(file), /Landing Page Básica \(1 página\)/);
  }
  assert.match(web, /const WEB_DE=/);
});
test('landing page and video keep working contact links and price styles', () => {
  for (const p of ['video-ia/index.html', 'landing-pages/index.html']) {
    assert.match(read(p), /https:\/\/wa\.me\/5541999999937/);
    assert.match(read(p), /assets\/lp-campaigns\.css\?v=20261206-paleta-marca/);
  }
  assert.match(read('assets/lp-campaigns.css'), /\.discount-price/);
  assert.match(read('servicos/service-page.css'), /\.discount-price/);
});

test('catalog pricing JavaScript compiles without syntax errors', () => {
  const vm = require('node:vm');
  const scripts = [...web.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)];
  const pricingScript = scripts.find(match => match[1].includes('const SERVICES='));
  assert.ok(pricingScript, 'Main pricing script not found');
  assert.doesNotThrow(() => new vm.Script(pricingScript[1]));
});

test('saved quotes remove the editor and use current prices without losing quantities', () => {
  const vm = require('node:vm');
  const saved = [
    { n: 'Editor independente + HTML', c: 'Web / HTML', p: 1199, q: 1 },
    { n: 'Landing Page HTML Essencial (até 3 seções)', c: 'Web / HTML', p: 399, q: 2 },
    { n: 'HTML + domínio publicado*', c: 'Web / HTML', p: 1399, q: 1 },
    { n: 'Pacote com 10 imagens de produto', c: 'E-commerce', p: 200, q: 1 },
    { n: 'Vídeo IA Start (5–8 segundos)', c: 'Motion e VFX', p: 299, q: 3 },
  ];
  for (const file of ['servicos/index.html', 'wix-preview/servicos/index.html']) {
    const html = read(file);
    const services = html.match(/const SERVICES=\[[\s\S]*?\n\];/)[0];
    const restore = html.match(/const KEY='[\s\S]*?(?=\nconst filters)/)[0];
    const restored = JSON.parse(vm.runInNewContext(services + '\n' + restore + '\nJSON.stringify(cart)', {
      localStorage: { getItem: () => JSON.stringify(saved) },
    }));
    const startPrice = 50;
    assert.deepEqual(restored.map(({ n, p, q }) => ({ n, p, q })), [
      { n: 'Landing Page Básica (1 página)', p: 200, q: 2 },
      { n: 'Criação de sites', p: 300, q: 1 },
      { n: 'Pacote com 10 imagens de produto', p: 200, q: 1 },
      { n: 'Vídeo IA Start (5–8 segundos)', p: startPrice, q: 3 },
    ], file);
    assert.equal(restored.reduce((sum, item) => sum + item.p * item.q, 0), 900 + startPrice * 3, file);
  }
});

test('promotional labels use Brazilian Portuguese and preserve the starting-price qualifiers', () => {
  const files = ['servicos/index.html', 'landing-pages/index.html', 'servicos/sites-html/index.html', 'servicos/motion-design-vfx/index.html', 'servicos/identidade-visual-branding/index.html', 'servicos/modelagem-3d-produto/index.html'];
  for (const file of files) {
    const html = read(file);
    const pairs = [...html.matchAll(/<s(?:\s[^>]*)?>De: R\$\u00a0[\d.]+,\d{2}<\/s><(?:span|strong)(?:\s[^>]*)?>Por: (?:a partir de )?R\$\u00a0[\d.]+,\d{2}/g)];
    assert.ok(pairs.length >= 2, 'Missing localized price pairs in ' + file);
    assert.doesNotMatch(html, />(?:DE|POR): R\$/);
  }
  assert.match(web, /promoPair\(s\[2\]\*2,s\[2\],true\)/);
  assert.match(read('video-ia/index.html'), /<s>De: R\$\u00a0100,00<\/s><strong class="discount-price">Por: a partir de R\$\u00a050,00/);
});
