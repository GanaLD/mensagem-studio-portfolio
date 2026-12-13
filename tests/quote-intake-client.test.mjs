import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { webcrypto } from "node:crypto";
import { TextEncoder } from "node:util";

const source = fs.readFileSync(new URL("../assets/quote-intake.js", import.meta.url), "utf8");

function createHarness({ email = "cliente.teste@example.test", marketing = false, response, deferFetch = false, hasService = true, popupBlocked = false } = {}) {
  const values = {
    clientName: "Cliente Fictício",
    clientEmail: email,
    brandName: "Marca de Teste",
    deadline: "Sem prazo",
    details: "Briefing fictício para validar o fluxo.",
    marketingEmailOptIn: { checked: marketing, disabled: false },
    msWebsite: "",
  };
  const controls = {};
  for (const [id, value] of Object.entries(values)) {
    if (typeof value === "string") {
      controls[id] = {
        value,
        disabled: false,
        customError: "",
        listeners: {},
        checkValidity() { return !this.customError && (!this.value || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.value)); },
        reportValidity() {},
        setCustomValidity(message) { this.customError = message; },
        addEventListener(name, callback) { this.listeners[name] = callback; },
      };
    } else controls[id] = value;
  }
  const button = () => ({ onclick: null, disabled: false, hidden: false, attributes: {}, setAttribute(name, value) { this.attributes[name] = value; } });
  const send = button();
  const whatsapp = button();
  whatsapp.hidden = true;
  const retry = button();
  const status = { textContent: "", dataset: {} };
  const item = {
    querySelector(selector) {
      if (selector === "strong") return { textContent: "Arte avulsa para post ou story" };
      if (selector === ".qty span") return { textContent: "2" };
      return null;
    },
  };
  const session = new Map();
  let fetchCalls = 0;
  const posted = [];
  let resolveFetch;
  const fakeFetch = async (_url, options) => {
    order.push("fetch");
    fetchCalls++;
    posted.push(JSON.parse(options.body));
    if (deferFetch && fetchCalls === 1) return new Promise((resolve) => { resolveFetch = resolve; });
    return response ? response() : Response.json({
      saved: true,
      protocol: "MS-0123456789ABCDEF0123456789ABCDEF",
      notifications: { studio: "sent", customer: "sent" },
      marketing: marketing ? "confirmation_pending" : "not_requested",
    }, { status: 201 });
  };
  const events = [];
  const opened = [];
  const order = [];
  const popups = [];
  const window = {
    sessionStorage: { getItem(key) { return session.get(key) ?? null; }, setItem(key, value) { session.set(key, value); } },
    MSAnalytics: { event(name, data) { events.push({ name, data }); } },
    MSGoogleAds: { trackWhatsApp() { events.push({ name: "ads" }); } },
    location: { assign(url) { order.push("navigate"); opened.push(url); } },
    open(url) {
      assert.equal(url, "");
      order.push("reserve");
      if (popupBlocked) return null;
      const popup = {
        opener: window,
        closed: false,
        location: { replace(destination) { order.push("navigate"); opened.push(destination); } },
        close() { this.closed = true; },
      };
      popups.push(popup);
      return popup;
    },
  };
  const document = {
    getElementById(id) {
      return ({ sendBtn: send, whatsappFallback: whatsapp, retryQuote: retry, quoteFeedback: status })[id] || controls[id] || null;
    },
    querySelectorAll(selector) { return selector === "#items .item" && hasService ? [item] : []; },
  };
  const context = {
    window, document, crypto: webcrypto, TextEncoder, fetch: fakeFetch,
    encodeURIComponent, Response, console,
  };
  vm.runInNewContext(source, context);
  return {
    send, whatsapp, retry, status, controls, posted, events, opened, order, popups,
    fetchCount: () => fetchCalls,
    resolveFetch: (value) => resolveFetch(value),
  };
}

test("invalid e-mail blocks the handoff and storage; correcting or clearing it remains possible", async () => {
  const h = createHarness({ email: "nao-e-email" });
  await h.send.onclick();
  assert.equal(h.fetchCount(), 0);
  assert.equal(h.status.dataset.state, "error");
  assert.equal(h.send.hidden, false);
  assert.equal(h.whatsapp.hidden, true);
  assert.equal(h.opened.length, 0);
  assert.equal(h.popups.length, 0);
  assert.equal(h.events.length, 0);
});

test("a corrected e-mail clears the previous custom validation error", async () => {
  const h = createHarness({ email: "nao-e-email" });
  await h.send.onclick();
  assert.equal(h.fetchCount(), 0);
  h.controls.clientEmail.value = "cliente@example.com";
  h.controls.clientEmail.listeners.input();
  assert.equal(h.controls.clientEmail.checkValidity(), true);
  await h.send.onclick();
  assert.equal(h.fetchCount(), 1);
  assert.equal(h.status.dataset.state, "success");
});

test("database failure does not show quote success and keeps WhatsApp available", async () => {
  const h = createHarness({
    response: async () => Response.json({ error: "quote_service_unavailable" }, { status: 503 }),
  });
  await h.send.onclick();
  assert.equal(h.status.dataset.state, "error");
  assert.match(h.status.textContent, /não foi possível registrar/i);
  assert.equal(h.send.hidden, false);
  assert.equal(h.whatsapp.hidden, false);
  assert.equal(h.popups[0].closed, true);
  assert.equal(h.opened.length, 0);
  h.whatsapp.onclick();
  assert.equal(h.opened.length, 1);
  const fallback = new URL(h.opened[0]).searchParams.get("text");
  assert.match(fallback, /Cliente Fictício/);
  assert.doesNotMatch(fallback, /MS-|cliente\.teste/);
  assert.equal(h.events.filter((e) => e.name === "ads").length, 1);
});

test("successful request stores the protocol and analytics contain no e-mail or briefing", async () => {
  const h = createHarness({ marketing: true });
  await h.send.onclick();
  assert.equal(h.status.dataset.state, "success");
  assert.match(h.status.textContent, /MS-0123456789ABCDEF0123456789ABCDEF/);
  assert.match(h.status.textContent, /confirme no e-mail separado/i);
  assert.equal(h.posted[0].marketing_opt_in, true);
  assert.deepEqual(h.events.map((e) => e.name), ["quote_submit", "whatsapp_click", "ads"]);
  assert.deepEqual(h.order, ["reserve", "fetch", "navigate"]);
  assert.equal(h.popups[0].opener, null);
  const url = new URL(h.opened[0]);
  assert.equal(url.hostname, "wa.me");
  assert.match(url.searchParams.get("text"), /MS-0123456789ABCDEF0123456789ABCDEF/);
  assert.doesNotMatch(url.searchParams.get("text"), /cliente\.teste|briefing|Cliente Fictício/i);
  assert.match(h.status.textContent, /envie no WhatsApp/i);
  assert.doesNotMatch(JSON.stringify(h.events), /cliente\.teste|fictício|Marca de Teste/i);
  assert.equal(h.send.hidden, true);
});

test("empty e-mail remains optional and an empty service cart remains submittable", async () => {
  const h = createHarness({ email: "", hasService: false });
  h.controls.clientName.value = "";
  h.controls.brandName.value = "";
  h.controls.deadline.value = "";
  h.controls.details.value = "";
  await h.send.onclick();
  assert.equal(h.posted.length, 1);
  assert.equal(h.posted[0].email, "");
  assert.equal(h.opened.length, 1);
  assert.equal(h.events.filter((e) => e.name === "ads").length, 0);
  h.whatsapp.onclick();
  assert.equal(h.events.filter((e) => e.name === "ads").length, 0);
  assert.equal(h.status.dataset.state, "success");
});

test("a rapid double click creates one request; a retry reuses the same request id", async () => {
  const h = createHarness({ deferFetch: true });
  const first = h.send.onclick();
  const second = h.send.onclick();
  await new Promise((resolve) => setTimeout(resolve, 30));
  assert.equal(h.fetchCount(), 1);
  h.resolveFetch(Response.json({ error: "temporary" }, { status: 503 }));
  await Promise.all([first, second]);
  const firstId = h.posted[0].request_id;
  h.send.disabled = false;
  await h.send.onclick();
  assert.equal(h.fetchCount(), 2);
  assert.equal(h.posted[1].request_id, firstId);
});

test("blocked pop-up keeps the saved request and gives an explicit WhatsApp action", async () => {
  const h = createHarness({ popupBlocked: true });
  await h.send.onclick();
  assert.equal(h.status.dataset.state, "success");
  assert.equal(h.whatsapp.hidden, false);
  assert.equal(h.opened.length, 0);
  assert.deepEqual(h.events.map((e) => e.name), ["quote_submit"]);
  h.whatsapp.onclick();
  assert.match(new URL(h.opened[0]).searchParams.get("text"), /MS-0123456789ABCDEF0123456789ABCDEF/);
  assert.deepEqual(h.events.map((e) => e.name), ["quote_submit", "whatsapp_click", "ads"]);
  assert.equal(h.fetchCount(), 1);
});

test("retrying notifications reuses the stored quote and does not open WhatsApp again", async () => {
  const h = createHarness({
    response: () => Response.json({
      saved: true,
      protocol: "MS-0123456789ABCDEF0123456789ABCDEF",
      notifications: { studio: "sent", customer: "pending" },
    }, { status: 201 }),
  });
  await h.send.onclick();
  assert.equal(h.retry.hidden, false);
  await h.retry.onclick();
  assert.equal(h.opened.length, 1);
  assert.equal(h.posted[0].request_id, h.posted[1].request_id);
  assert.equal(h.events.filter((e) => e.name === "quote_submit").length, 1);
  assert.equal(h.events.filter((e) => e.name === "ads").length, 1);
});

test("a service without email passes the displayed protocol and converts once", async () => {
  const h = createHarness({ email: "" });
  await Promise.all([h.send.onclick(), h.send.onclick()]);
  const protocol = h.status.textContent.match(/MS-[A-F0-9]{32}/)[0];
  assert.equal(h.fetchCount(), 1);
  assert.equal(h.opened.length, 1);
  assert.ok(new URL(h.opened[0]).searchParams.get("text").includes(protocol));
  assert.equal(h.events.filter((e) => e.name === "ads").length, 1);
});

test("invalid email after a failed save does not convert via fallback", async () => {
  const h = createHarness({ response: () => Response.json({}, { status: 503 }) });
  await h.send.onclick();
  h.controls.clientEmail.value = "invalido";
  h.whatsapp.onclick();
  assert.equal(h.events.filter((e) => e.name === "ads").length, 0);
});
