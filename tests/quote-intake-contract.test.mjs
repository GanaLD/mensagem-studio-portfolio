import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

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
