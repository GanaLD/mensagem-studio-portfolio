import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import {stripTypeScriptTypes} from "node:module";

const root = new URL("../", import.meta.url);
const edge = fs.readFileSync(new URL("../supabase/functions/quote-intake/index.ts", import.meta.url), "utf8");
const versioned = fs.readFileSync(new URL("../supabase/migrations/20261206132400_mensagem_studio_private_quote_intake.sql", import.meta.url), "utf8");
const queue = fs.readFileSync(new URL("../supabase/migrations/20261206150314_mensagem_studio_quote_delivery_queue.sql", import.meta.url), "utf8");

test("edge function validates and limits payload, origin, email, honeypot and catalog", () => {
  assert.match(edge, /ALLOWED_ORIGINS/);
  assert.match(edge, /content-length/);
  assert.match(edge, /payload_too_large/);
  assert.match(edge, /invalid_email/);
  assert.match(edge, /request\.headers\.get\("cf-connecting-ip"\)/);
  assert.match(edge, /input\.website/);
  assert.match(edge, /marketing_opt_in === true && Boolean\(rawEmail\)/);
  assert.match(edge, /CATALOG\[name\]/);
  assert.match(edge, /p_rate_key: rateKey/);
});

test("only the server uses the service key and the quote record is idempotent", () => {
  assert.match(edge, /SUPABASE_SERVICE_ROLE_KEY/);
  assert.match(edge, /\/rest\/v1\/rpc\//);
  assert.match(edge, /request_id/);
  assert.match(versioned, /p_request_id uuid/);
  assert.match(versioned, /request_mismatch/);
  assert.match(versioned, /prior\.protocol/);
  assert.match(versioned, /service_role/);
  assert.doesNotMatch(versioned, /grant (select|insert|update|delete).*anon/i);
  assert.match(queue, /ms_quote_claim_delivery/);
  assert.match(queue, /ms_quote_finish_delivery/);
  assert.match(queue, /state = 'pending'/);
});

test("transactional notices use commercial Reply-To and idempotent provider sends", () => {
  assert.match(edge, /gabriel@mensagemstudio\.com\.br/);
  assert.match(edge, /reply_to: replyTo/);
  assert.match(edge, /Idempotency-Key/);
  assert.match(edge, /Recebemos seu pedido de orçamento/);
  assert.match(edge, /approval|aprovação de preço/i);
  assert.match(edge, /p_state: failure\.state/);
  assert.match(edge, /p_retry_seconds: failure\.retrySeconds/);
  assert.match(edge, /Ambiguous provider\/network outcomes/);
  assert.match(edge, /classifyProviderFailure\(resend\.status, lease\.attempts\)/);
  assert.match(edge, /classifyProviderFailure\(subscribe\.status, lease\.attempts\)/);
  assert.match(edge, /Idempotency-Key/);
});

test("marketing requires consent, a list configured for double opt-in and a separate provider step", () => {
  assert.match(edge, /KLAVIYO_PRIVATE_API_KEY/);
  assert.match(edge, /KLAVIYO_LIST_ID/);
  assert.match(edge, /KLAVIYO_LIST_DOUBLE_OPT_IN/);
  assert.match(edge, /confirmation_pending/);
  assert.match(edge, /profile-subscription-bulk-create-jobs/);
  assert.match(edge, /Klaviyo returns HTTP 202 with no response body/);
  assert.doesNotMatch(edge, /subscribe\.json\(\)/);
  assert.match(queue, /'marketing'/);
});

const fixtureProtocol = "MS-0123456789ABCDEF0123456789ABCDEF";
const fixtureEmail = "cliente@example.test";
const fixtureName = "Pessoa & Exemplo";
const fixtureDetails = "Briefing fictício, não colocar no link.";
const fixtureBrand = "Marca fictícia";

async function simulateQuote(email, marketingOptIn = false) {
  const env = {
    SUPABASE_URL: "https://database.example.test",
    SUPABASE_SERVICE_ROLE_KEY: "fixture-only",
    RESEND_API_KEY: "fixture-only",
    RESEND_FROM: "Studio <estudio@example.test>",
    KLAVIYO_PRIVATE_API_KEY: "fixture-only",
    KLAVIYO_LIST_ID: "fixture-only",
    KLAVIYO_LIST_DOUBLE_OPT_IN: "true",
  };
  const outbound = [];
  let handle;
  let record;
  const code = stripTypeScriptTypes(edge.replace(/^import .+;\r?\n/gm, ""));
  vm.runInNewContext(code, {
    Deno: {env: {get: (key) => env[key]}, serve: (handler) => {handle = handler;}},
    Request, Response, Headers, URL, TextEncoder, crypto,
    fetch: async (url, init) => {
      const body = JSON.parse(init.body);
      if (url === "https://api.resend.com/emails") {
        outbound.push({provider: "resend", body});
        return Response.json({id: "fixture-mail"});
      }
      if (url === "https://a.klaviyo.com/api/profile-subscription-bulk-create-jobs/") {
        outbound.push({provider: "klaviyo", body});
        return new Response(null, {status: 202});
      }
      switch (url) {
        case env.SUPABASE_URL + "/rest/v1/rpc/ms_quote_record":
          record = {protocol: fixtureProtocol, contact_email: body.p_email, request_data: body.p_data};
          return Response.json(fixtureProtocol);
        case env.SUPABASE_URL + "/rest/v1/rpc/ms_quote_get_request":
          return Response.json([record]);
        case env.SUPABASE_URL + "/rest/v1/rpc/ms_quote_claim_delivery":
          return Response.json([{attempts: 1}]);
        case env.SUPABASE_URL + "/rest/v1/rpc/ms_quote_finish_delivery":
          return Response.json(null);
        default:
          throw new Error("Fixture has no mock for " + url);
      }
    },
  });
  const response = await handle(new Request("http://127.0.0.1:4173/quote-intake", {
    method: "POST",
    headers: {"origin": "http://127.0.0.1:4173", "content-type": "application/json"},
    body: JSON.stringify({
      request_id: "a766d348-b089-4bd8-918d-ba0580f36441",
      name: fixtureName, email, brand: fixtureBrand, details: fixtureDetails, marketing_opt_in: marketingOptIn,
      services: [{name: "Arte avulsa para post ou story", quantity: 1}],
    }),
  }));
  assert.equal(response.status, 201);
  return {outbound, result: await response.json()};
}

test("mocked customer email provides the same protocol-only WhatsApp handoff in text and HTML", async () => {
  const {outbound, result} = await simulateQuote(fixtureEmail);
  assert.deepEqual(result.notifications, {studio: "sent", customer: "sent"});
  assert.equal(result.protocol, fixtureProtocol);
  assert.equal(outbound.length, 2);
  const customer = outbound.find(({body}) => body.to === fixtureEmail).body;
  const studio = outbound.find(({body}) => body.to === "gabriel@mensagemstudio.com.br").body;
  assert.equal(customer.reply_to, studio.to);
  assert.ok(studio.text.includes(fixtureDetails));
  const plainUrl = customer.text.match(/https:\/\/wa\.me\/[^\s]+/)?.[0];
  const htmlUrl = customer.html.match(/href="(https:\/\/wa\.me\/[^"]+)"/)?.[1];
  assert.ok(plainUrl && htmlUrl);
  assert.equal(plainUrl, htmlUrl);
  const url = new URL(plainUrl);
  assert.equal(url.origin, "https://wa.me");
  assert.equal(url.pathname, "/5541999999937");
  assert.deepEqual([...url.searchParams.keys()], ["text"]);
  assert.equal(url.searchParams.get("text"), "Olá, Mensagem Studio! Gostaria de dar andamento ao meu pedido de orçamento nº " + fixtureProtocol + ".");
  assert.match(customer.html, /Pessoa &amp; Exemplo/);
  for (const part of [customer.text, customer.html]) {
    assert.match(part, /abra o WhatsApp e envie a mensagem/);
    assert.match(part, /Abrir WhatsApp com o protocolo/);
    assert.match(part, /não (representa )?(a )?aprovação de preço ou escopo/);
    assert.doesNotMatch(part, /entraremos em contato|se preferir/i);
  }
});

test("mocked quote without email still saves and only notifies the studio", async () => {
  const {outbound, result} = await simulateQuote("", true);
  assert.equal(result.protocol, fixtureProtocol);
  assert.deepEqual(result.notifications, {studio: "sent"});
  assert.equal(result.marketing, "not_requested");
  assert.deepEqual(outbound.map(({provider, body}) => [provider, body.to]), [["resend", "gabriel@mensagemstudio.com.br"]]);
});

test("mocked marketing opt-in stays separate from the optional customer receipt", async () => {
  const {outbound, result} = await simulateQuote(fixtureEmail, true);
  assert.deepEqual(outbound.map(({provider}) => provider), ["resend", "resend", "klaviyo"]);
  assert.deepEqual(result.notifications, {studio: "sent", customer: "sent", marketing: "confirmation_pending"});
});
