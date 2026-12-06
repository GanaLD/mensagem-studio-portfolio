import test from "node:test";
import assert from "node:assert/strict";
import { classifyProviderFailure, retryDelay } from "../supabase/functions/quote-intake/delivery-policy.mjs";

test("transient provider failures are retried with bounded exponential backoff", () => {
  assert.deepEqual(classifyProviderFailure(429, 1), { state: "pending", retrySeconds: 30 });
  assert.deepEqual(classifyProviderFailure(503, 2), { state: "pending", retrySeconds: 60 });
  assert.deepEqual(classifyProviderFailure(500, 20), { state: "pending", retrySeconds: 3600 });
  assert.equal(retryDelay(0), 30);
});

test("permanent provider failures are quarantined for review without automatic resend", () => {
  assert.deepEqual(classifyProviderFailure(400, 1), { state: "review", retrySeconds: 0 });
  assert.deepEqual(classifyProviderFailure(401, 8), { state: "review", retrySeconds: 0 });
});
