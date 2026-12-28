const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const repo = path.join(__dirname, "..");
const read = (relativePath) => fs.readFileSync(path.join(repo, relativePath), "utf8");

function verifyMarketingIsSeparate(html, requireSeparateConfirmation = false) {
  assert.match(html, /id="marketingEmailOptIn"[^>]+type="checkbox"/);
  assert.doesNotMatch(html, /id="marketingEmailOptIn"[^>]+checked(?:\s|>)/);
  if (requireSeparateConfirmation) assert.match(html, /confirmação em um e-mail separado/i);
}

test("preview copy remains unchanged and keeps its existing WhatsApp flow", () => {
  const html = read("wix-preview/servicos/index.html");
  assert.match(html, /id="clientEmail"[^>]+type="email"/);
  verifyMarketingIsSeparate(html);
  assert.match(html, /id="sendBtn">Finalizar pelo WhatsApp/);
});

if (process.env.QUOTE_VERIFY_PRODUCTION === "1") {
  test("production quote drawer makes WhatsApp the next step and leaves email optional", () => {
    const html = read("servicos/index.html");
    const drawerStart = html.indexOf('<aside class="drawer"');
    const drawerEnd = html.indexOf("</aside>", drawerStart) + 8;
    const drawer = html.slice(drawerStart, drawerEnd);
    assert.match(drawer, /id="clientEmail"[^>]+type="email"/);
    assert.doesNotMatch(drawer, /\brequired(?:\s|>)/i);
    verifyMarketingIsSeparate(drawer, true);
    assert.match(drawer, /id="sendBtn"[^>]*>Registrar e continuar pelo WhatsApp/);
    assert.match(drawer, /id="whatsappFallback"[^>]*hidden[^>]*>Falar diretamente no WhatsApp/);
    assert.match(drawer, /Para dar andamento ao orçamento, envie a mensagem pelo WhatsApp/);
    assert.doesNotMatch(drawer, /WhatsApp com o protocolo preenchido/i);
    assert.match(drawer, /role="status" aria-live="polite"/);
    assert.match(html, /src="\/assets\/quote-intake\.js\?v=20261228-mensagem"/);
    assert.doesNotMatch(html, /Seu e-mail será incluído na solicitação enviada pelo WhatsApp/);
    assert.doesNotMatch(html, /if\(!cart\.length\)\{openDrawer\(\);return\}/);
  });

  test("browser sends quote data only to server and never sends PII to analytics", () => {
    const js = read("assets/quote-intake.js");
    assert.match(js, /functions\/v1\/quote-intake/);
    assert.doesNotMatch(js, /\/rest\/v1\/|service_role|SUPABASE_SECRET/i);
    assert.match(js, /window\.MSAnalytics\?\.event\("quote_submit", \{/);
    const event = js.match(/window\.MSAnalytics\?\.event\("quote_submit", \{[\s\S]*?\}\);/)?.[0] || "";
    assert.doesNotMatch(event, /payload\.email|payload\.details,|payload\.brand,|payload\.name,/i);
    assert.match(js, /requestIdFor/);
    assert.match(js, /retryQuote/);
  });
}