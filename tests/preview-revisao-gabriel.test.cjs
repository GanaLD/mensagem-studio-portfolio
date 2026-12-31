// Regras da revisão de 31/12/2026: notebook sempre na rolagem, ordem da Home e WhatsApp em todas as páginas do preview.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const raiz = path.join(__dirname, '..', 'wix-preview');
const ler = (arquivo) => fs.readFileSync(path.join(raiz, arquivo), 'utf8');

test('a cena do notebook nunca é pulada na Home do preview', () => {
  const home = ler('index.html');
  assert.doesNotMatch(home, /bypassScene|inactive-scene/);
  assert.match(home, /cena-hero-1\/visualizador\.html/);
});

test('só a abertura do notebook retém a rolagem enquanto carrega', () => {
  const home = ler('index.html');
  const bridge = home.split('<script id="cena-hero-1-v4-bridge">')[1].split('</script>')[0];
  assert.match(bridge, /state\.waiting=!state\.ready/);
  assert.match(bridge, /MS_CENA_HERO_READY.*visibleFrame===true/);
  assert.match(bridge, /MS_CENA_HERO_ERROR.*recover\(\)/);
  assert.doesNotMatch(bridge, /Tentar novamente|sem-3d|bypassed/);
  const hero = home.split('let heroImmersiveProgress=')[1].split('let heroWeaponPromise=')[0];
  assert.doesNotMatch(hero, /scrollTo\(|holdHeroCharacter/);
  assert.match(home, /#msUnifiedHeroStage \.hero-art\.is-model-3d \.hero-model-3d/);
});

test('WhatsApp mantém o relevo frontal e inclina somente com mouse', () => {
  const css = ler('assets/whatsapp-flutuante.css');
  const js = ler('assets/whatsapp-flutuante.js');
  assert.doesNotMatch(css, /@keyframes|animation:/);
  assert.match(css, /rotateX\(var\(--rx,0deg\)\) rotateY\(var\(--ry,0deg\)\)/);
  assert.match(css, /translateZ\(/);
  assert.match(js, /event\.pointerType !== 'mouse'/);
  assert.match(js, /'pointerleave'/);
  assert.match(js, /removeProperty\('--r[xy]'\)/);
});

test('livro antes da GSAP e carrossel de serviços depois dela', () => {
  const home = ler('index.html');
  const posicoes = ['<section id="caderno"', 'id="word"', '<section id="services"', 'id="afterWord"'].map((t) => home.indexOf(t));
  posicoes.forEach((p) => assert.ok(p > 0));
  assert.deepEqual(posicoes, [...posicoes].sort((a, b) => a - b));
});

// Peças exibidas dentro de outras páginas (iframe): a página que as contém já traz o botão.
const EMBUTIDAS = new Set(['assets/casa-hero/index.html', 'assets/showcases/proof/html5/index.html', 'portfolio/iphone-showcase/index.html']);

test('todas as páginas do preview carregam o WhatsApp flutuante', () => {
  const faltando = [];
  const andar = (pasta) => {
    for (const item of fs.readdirSync(path.join(raiz, pasta), { withFileTypes: true })) {
      const rel = path.join(pasta, item.name);
      if (item.isDirectory()) { andar(rel); continue; }
      if (item.name !== 'index.html' && rel !== '404.html') continue;
      if (EMBUTIDAS.has(rel.split(path.sep).join('/'))) continue;
      const html = ler(rel);
      if (/http-equiv=["']?refresh/i.test(html)) continue;
      if (!/global-ui\.js|whatsapp-flutuante/.test(html)) faltando.push(rel);
    }
  };
  andar('');
  assert.deepEqual(faltando, []);
});
