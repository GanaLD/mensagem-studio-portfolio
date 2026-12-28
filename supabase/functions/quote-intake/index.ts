import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { classifyProviderFailure } from "./delivery-policy.mjs";

const PROJECT_URL = Deno.env.get("SUPABASE_URL") || "https://ktkikndmcsezuivfcsft.supabase.co";
const STUDIO_EMAIL = "gabriel@mensagemstudio.com.br";
const BUSINESS_WHATSAPP = "5541999999937";
const ALLOWED_ORIGINS = new Set([
  "https://mensagemstudio.shop",
  "https://www.mensagemstudio.shop",
  "http://localhost:4173",
  "http://127.0.0.1:4173",
]);

const CATALOG: Record<string, string> = {
  "Arte avulsa para post ou story": "Social Media",
  "Carrossel com até 5 páginas": "Social Media",
  "Pacote com 10 criativos": "Social Media",
  "Reel básico de até 90 segundos": "Edição de vídeo",
  "Reel com motion, legendas e efeitos": "Edição de vídeo",
  "Pacote 4 Reels": "Edição de vídeo",
  "Edição de vídeo PRO": "Edição de vídeo",
  "Diária de serviços para audiovisual": "Produção",
  "Animação de logotipo": "Motion e VFX",
  "Motion + VFX": "Motion e VFX",
  "Pack 4 Vídeos": "Motion e VFX",
  "Vídeo IA Start (5–8 segundos)": "Vídeo",
  "Vídeo com IA (15 segundos ou mais)": "Vídeo",
  "Comercial completo": "Vídeo",
  "Correção básica": "Fotos",
  "Retoque avançado": "Fotos",
  "Pacote com 20 fotos": "Fotos",
  "Montagem simples": "Edição criativa de imagens",
  "Composição publicitária": "Edição criativa de imagens",
  "Composição complexa": "Edição criativa de imagens",
  "Manual essencial": "Identidade",
  "Manual completo": "Identidade",
  "Key visual de campanha": "Campanhas",
  "Pacote visual de campanha": "Campanhas",
  "Direção de arte": "Campanhas",
  "Imagem tratada de produto": "E-commerce",
  "Pacote com 10 imagens de produto": "E-commerce",
  "Kit visual para marketplace": "E-commerce",
  "Banner para loja ou coleção": "E-commerce",
  "Ilustração individual": "Narrativa Visual",
  "Criação de personagem": "Narrativa Visual",
  "Roteiro curto publicitário": "Narrativa Visual",
  "Storyboard com até 8 quadros": "Narrativa Visual",
  "Modelo 3D Produto": "3D",
  "Produto + vídeo render animado": "3D",
  "Ambiente 3D + produto + render": "3D",
  "Landing Page Básica (1 página)": "Web / HTML",
  "Criação de sites": "Web / HTML",
  "Site completo + domínio e hospedagem": "Web / HTML",
};

type DeliveryKind = "studio" | "customer" | "marketing";
type RequestData = {
  name: string;
  brand: string;
  deadline: string;
  details: string;
  services: Array<{ category: string; name: string; quantity: number }>;
  marketing_opt_in: boolean;
  attribution?: Record<string, string>;
};

function responseJson(status: number, body: Record<string, unknown>, origin: string | null): Response {
  const headers = new Headers({
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "Vary": "Origin",
  });
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    headers.set("Access-Control-Allow-Origin", origin);
    headers.set("Access-Control-Allow-Methods", "POST, OPTIONS");
    headers.set("Access-Control-Allow-Headers", "content-type, authorization");
  }
  return new Response(status === 204 ? null : JSON.stringify(body), { status, headers });
}

function secretKey(): string {
  const legacy = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (legacy) return legacy;
  try {
    const configured = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}");
    const values = Object.values(configured);
    if (values.length && typeof values[0] === "string") return values[0];
  } catch {
    // Missing server credentials are reported generically by callers.
  }
  return "";
}

function cleanText(value: unknown, maxLength: number, keepNewlines = false): string {
  if (typeof value !== "string") return "";
  const withoutControls = keepNewlines
    ? value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    : value.replace(/[\u0000-\u001F\u007F]/g, " ");
  return (keepNewlines ? withoutControls.replace(/[ \t\f\v]+/g, " ").replace(/\n{3,}/g, "\n\n") : withoutControls.replace(/\s+/g, " ")).trim().slice(0, maxLength);
}

function validEmail(value: string): boolean {
  return value.length <= 254 && /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/.test(value);
}

// Optional provenance only. This never qualifies a lead or proves a sale.
function validatedAttribution(raw: unknown): Record<string, string> | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return;
  const input = raw as Record<string, unknown>;
  if (input.consent !== "quote-origin-v1") return;
  const output: Record<string, string> = {};
  for (const key of ["utm_source", "utm_medium", "utm_campaign", "utm_content"]) {
    const value = input[key];
    if (typeof value === "string" && /^[\p{L}\p{N} _.-]{1,100}$/u.test(value)) output[key] = value;
  }
  for (const key of ["gclid", "gbraid", "wbraid"]) {
    const value = input[key];
    if (typeof value === "string" && /^[A-Za-z0-9_-]{8,256}$/.test(value)) {
      output[key] = value;
      break;
    }
  }
  if (Object.keys(output).length) return { consent: "quote-origin-v1", ...output };
}

function uuid(value: unknown): value is string {
  return typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

async function sha256(value: string): Promise<string> {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function rpc(name: string, body: Record<string, unknown>): Promise<unknown> {
  const key = secretKey();
  if (!key) throw new Error("server_config");
  const result = await fetch(PROJECT_URL + "/rest/v1/rpc/" + name, {
    method: "POST",
    headers: {
      "apikey": key,
      "Authorization": "Bearer " + key,
      "Content-Type": "application/json",
      "Accept": "application/json",
    },
    body: JSON.stringify(body),
  });
  if (!result.ok) {
    const text = await result.text();
    if (text.includes("rate_limited")) throw new Error("rate_limited");
    if (text.includes("request_mismatch")) throw new Error("request_mismatch");
    if (result.status < 500 && (text.includes("invalid_request") || text.includes("invalid_delivery"))) {
      throw new Error("invalid_request");
    }
    throw new Error("database_unavailable");
  }
  return result.json();
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[character] || character);
}

function textForEmail(value: string): string {
  return value || "Não informado";
}

function emailPayload(kind: "studio" | "customer", protocol: string, email: string | null, data: RequestData) {
  const serviceText = data.services.length
    ? data.services.map((item) => "- " + item.name + " (" + item.quantity + "x)").join("\n")
    : "Nenhum serviço pré-selecionado.";
  const serviceHtml = data.services.length
    ? data.services.map((item) => "<li>" + escapeHtml(item.name) + " · " + item.quantity + "x</li>").join("")
    : "<li>Nenhum serviço pré-selecionado.</li>";
  const from = Deno.env.get("RESEND_FROM") || "";
  const replyTo = STUDIO_EMAIL;
  if (kind === "studio") {
    const text = [
      "Novo pedido de orçamento " + protocol,
      "",
      "Nome: " + textForEmail(data.name),
      "E-mail: " + textForEmail(email || ""),
      "Marca / empresa: " + textForEmail(data.brand),
      "Prazo: " + textForEmail(data.deadline),
      "",
      "Serviços:",
      serviceText,
      "",
      "",
      "Briefing:",
      textForEmail(data.details),
      "",
      "Consentimento de marketing: " + (data.marketing_opt_in ? "solicitado; confirmação pendente na lista" : "não solicitado"),
    ].join("\n");
    const html = "<main style=\"font:15px/1.55 Arial,sans-serif;color:#132348;max-width:640px;margin:24px auto;padding:28px;border:1px solid #e5e9f0;border-radius:18px\"><div style=\"height:7px;background:#164DDA;border-radius:9px\"></div><h1 style=\"font-size:22px\">Novo pedido de orçamento</h1><p><strong>Protocolo " + escapeHtml(protocol) + "</strong></p><p><b>Nome:</b> " + escapeHtml(textForEmail(data.name)) + "<br><b>E-mail:</b> " + escapeHtml(textForEmail(email || "")) + "<br><b>Marca:</b> " + escapeHtml(textForEmail(data.brand)) + "<br><b>Prazo:</b> " + escapeHtml(textForEmail(data.deadline)) + "</p><h2 style=\"font-size:16px\">Serviços</h2><ul>" + serviceHtml + "</ul><h2 style=\"font-size:16px\">Briefing</h2><p style=\"white-space:pre-wrap\">" + escapeHtml(textForEmail(data.details)) + "</p><p style=\"background:#fff8d6;padding:12px;border-radius:10px\">Consentimento para novidades: " + (data.marketing_opt_in ? "solicitado; a pessoa ainda precisa confirmar na lista." : "não solicitado.") + "</p></main>";
    return { from, to: STUDIO_EMAIL, reply_to: replyTo, subject: "Novo pedido de orçamento " + protocol, text, html };
  }

  if (kind === "customer") {
    const whatsappUrl = "https://wa.me/" + BUSINESS_WHATSAPP + "?text=" + encodeURIComponent("Olá, Mensagem Studio! Gostaria de dar andamento ao meu pedido de orçamento nº " + protocol + ".");
    const text = "Olá" + (data.name ? ", " + data.name : "") + "!\n\nRecebemos seu pedido de orçamento nº " + protocol + ". Para dar andamento, abra o WhatsApp e envie a mensagem com esse protocolo.\n\nEste e-mail confirma o recebimento do pedido, não a aprovação de preço ou escopo. Os valores finais dependem da análise do projeto.\n\nAbrir WhatsApp com o protocolo: " + whatsappUrl;
    const html = "<main style=\"font:15px/1.6 Arial,sans-serif;color:#132348;max-width:600px;margin:24px auto;padding:30px;border:1px solid #e5e9f0;border-radius:20px;background:#fff\"><div style=\"height:8px;background:#FFDA27;border-radius:10px\"></div><p style=\"color:#164DDA;font-weight:700;letter-spacing:.08em;text-transform:uppercase;font-size:11px\">Mensagem Studio · Curitiba</p><h1 style=\"font-size:25px;line-height:1.25;margin:12px 0\">Olá" + (data.name ? ", " + escapeHtml(data.name) : "") + "!</h1><p>Recebemos seu pedido de orçamento. Para dar andamento, abra o WhatsApp e envie a mensagem com o protocolo abaixo.</p><section style=\"background:#f4f7ff;border-radius:14px;padding:18px 20px;margin:22px 0\"><p style=\"margin:0 0 5px;color:#5d6981;font-size:12px\">PROTOCOLO</p><p style=\"margin:0;color:#164DDA;font-size:22px;font-weight:700\">" + escapeHtml(protocol) + "</p></section><p>Este e-mail confirma o recebimento do pedido; não representa aprovação de preço ou escopo. Os valores finais dependem da análise do projeto.</p><p style=\"margin-top:24px\"><a href=\"" + escapeHtml(whatsappUrl) + "\" style=\"display:inline-block;background:#164DDA;color:#fff;text-decoration:none;padding:13px 18px;border-radius:10px;font-weight:700\">Abrir WhatsApp com o protocolo</a></p><p style=\"font-size:13px;color:#5d6981\">Mensagem Studio<br>gabriel@mensagemstudio.com.br</p></main>";
    return { from, to: email, reply_to: replyTo, subject: "Recebemos seu pedido de orçamento " + protocol, text, html };
  }

  const text = "Você pediu para receber novidades, portfólio e ofertas da Mensagem Studio.\n\nPara concluir a inscrição, confirme o e-mail separado que será enviado. Você só será incluído na lista depois dessa confirmação.\n\nPedido de orçamento: " + protocol;
  const html = "<main style=\"font:15px/1.6 Arial,sans-serif;color:#132348;max-width:600px;margin:24px auto;padding:28px;border:1px solid #e5e9f0;border-radius:18px\"><div style=\"height:7px;background:#164DDA;border-radius:9px\"></div><h1 style=\"font-size:22px\">Confirme sua inscrição</h1><p>Você pediu para receber novidades, portfólio e ofertas da Mensagem Studio. Enviaremos uma confirmação separada. Você só será incluído na lista depois de confirmar nesse e-mail.</p><p style=\"font-size:12px;color:#5d6981\">Este pedido de inscrição é separado do seu orçamento " + escapeHtml(protocol) + ".</p></main>";
  return { from, to: email, reply_to: replyTo, subject: "Confirme sua inscrição na Mensagem Studio", text, html };
}

async function processDelivery(requestId: string, kind: DeliveryKind): Promise<string> {
  if (kind === "marketing" && (
    !Deno.env.get("KLAVIYO_PRIVATE_API_KEY")
    || !Deno.env.get("KLAVIYO_LIST_ID")
    || Deno.env.get("KLAVIYO_LIST_DOUBLE_OPT_IN") !== "true"
  )) return "not_configured";

  if (kind !== "marketing" && (!Deno.env.get("RESEND_API_KEY") || !Deno.env.get("RESEND_FROM"))) {
    return "pending";
  }

  const claimed = await rpc("ms_quote_claim_delivery", { p_request_id: requestId, p_kind: kind });
  const lease = Array.isArray(claimed) ? claimed[0] as { attempts: number } | undefined : undefined;
  if (!lease) return "not_due";

  const request = await rpc("ms_quote_get_request", { p_request_id: requestId });
  const record = Array.isArray(request) ? request[0] as { protocol: string; contact_email: string | null; request_data: RequestData } | undefined : undefined;
  if (!record) {
    await rpc("ms_quote_finish_delivery", { p_request_id: requestId, p_kind: kind, p_state: "review", p_provider_id: null, p_retry_seconds: 0 });
    return "review";
  }

  try {
    if (kind === "marketing") {
      if (!record.contact_email) {
        await rpc("ms_quote_finish_delivery", { p_request_id: requestId, p_kind: kind, p_state: "review", p_provider_id: null, p_retry_seconds: 0 });
        return "review";
      }
      const subscribe = await fetch("https://a.klaviyo.com/api/profile-subscription-bulk-create-jobs/", {
        method: "POST",
        headers: {
          "Authorization": "Klaviyo-API-Key " + Deno.env.get("KLAVIYO_PRIVATE_API_KEY"),
          "accept": "application/vnd.api+json",
          "content-type": "application/vnd.api+json",
          "revision": "2026-10-15",
        },
        body: JSON.stringify({
          data: {
            type: "profile-subscription-bulk-create-job",
            attributes: {
              profiles: {
                data: [{
                  type: "profile",
                  attributes: {
                    email: record.contact_email,
                    subscriptions: { email: { marketing: { consent: "SUBSCRIBED" } } },
                  },
                }],
              },
            },
            relationships: {
              list: { data: { type: "list", id: Deno.env.get("KLAVIYO_LIST_ID") } },
            },
          },
        }),
      });
      if (!subscribe.ok) {
        const failure = classifyProviderFailure(subscribe.status, lease.attempts);
        await rpc("ms_quote_finish_delivery", {
          p_request_id: requestId,
          p_kind: kind,
          p_state: failure.state,
          p_provider_id: null,
          p_retry_seconds: failure.retrySeconds,
        });
        return failure.state;
      }
      // Klaviyo returns HTTP 202 with no response body for this endpoint.
      // The accepted job may already have sent the double-opt-in email.
      await rpc("ms_quote_finish_delivery", {
        p_request_id: requestId, p_kind: kind, p_state: "sent",
        p_provider_id: "klaviyo-accepted", p_retry_seconds: 0,
      });
      return "confirmation_pending";
    }

    const payload = emailPayload(kind, record.protocol, record.contact_email, record.request_data);
    const resend = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Authorization": "Bearer " + Deno.env.get("RESEND_API_KEY"),
        "Content-Type": "application/json",
        "Idempotency-Key": "ms-quote-" + requestId + "-" + kind,
      },
      body: JSON.stringify(payload),
    });
    if (!resend.ok) {
      const failure = classifyProviderFailure(resend.status, lease.attempts);
      await rpc("ms_quote_finish_delivery", {
        p_request_id: requestId,
        p_kind: kind,
        p_state: failure.state,
        p_provider_id: null,
        p_retry_seconds: failure.retrySeconds,
      });
      return failure.state;
    }
    const sent = await resend.json() as { id?: string };
    await rpc("ms_quote_finish_delivery", {
      p_request_id: requestId,
      p_kind: kind,
      p_state: "sent",
      p_provider_id: sent.id || "resend-accepted",
      p_retry_seconds: 0,
    });
    return "sent";
  } catch {
    // Ambiguous provider/network outcomes are quarantined to avoid duplicate sends.
    await rpc("ms_quote_finish_delivery", {
      p_request_id: requestId,
      p_kind: kind,
      p_state: "review",
      p_provider_id: null,
      p_retry_seconds: 0,
    }).catch(() => null);
    return "review";
  }
}

async function processRequest(requestId: string): Promise<Record<string, string>> {
  const request = await rpc("ms_quote_get_request", { p_request_id: requestId });
  const record = Array.isArray(request) ? request[0] as { contact_email: string | null; request_data: RequestData } | undefined : undefined;
  if (!record) throw new Error("database_unavailable");
  const kinds: DeliveryKind[] = ["studio"];
  if (record.contact_email) {
    kinds.push("customer");
    if (record.request_data.marketing_opt_in) kinds.push("marketing");
  }
  const results: Record<string, string> = {};
  for (const kind of kinds) results[kind] = await processDelivery(requestId, kind);
  return results;
}

function validationError(error: unknown, origin: string | null): Response {
  if (error instanceof Error && error.message === "rate_limited") {
    return responseJson(429, { error: "too_many_requests" }, origin);
  }
  if (error instanceof Error && error.message === "request_mismatch") {
    return responseJson(409, { error: "request_conflict" }, origin);
  }
  if (error instanceof Error && error.message === "invalid_request") {
    return responseJson(400, { error: "invalid_request" }, origin);
  }
  return responseJson(503, { error: "quote_service_unavailable" }, origin);
}

Deno.serve(async (request: Request) => {
  const origin = request.headers.get("origin");
  if (request.method === "OPTIONS") return responseJson(204, {}, origin);
  const url = new URL(request.url);

  if (request.method === "POST" && url.searchParams.get("worker") === "1") {
    const workerSecret = Deno.env.get("QUOTE_WORKER_SECRET");
    if (!workerSecret || request.headers.get("authorization") !== "Bearer " + workerSecret) {
      return responseJson(404, { error: "not_found" }, origin);
    }
    try {
      const due = await rpc("ms_quote_due_deliveries", { p_limit: 25 });
      const results: Record<string, string> = {};
      for (const item of (Array.isArray(due) ? due : []) as Array<{ request_id: string; kind: DeliveryKind }>) {
        results[item.request_id + ":" + item.kind] = await processDelivery(item.request_id, item.kind);
      }
      return responseJson(200, { processed: Object.keys(results).length }, origin);
    } catch {
      return responseJson(503, { error: "queue_unavailable" }, origin);
    }
  }

  if (request.method !== "POST" || !origin || !ALLOWED_ORIGINS.has(origin)) {
    return responseJson(403, { error: "origin_not_allowed" }, origin);
  }
  if (!request.headers.get("content-type")?.toLowerCase().includes("application/json")) {
    return responseJson(415, { error: "json_required" }, origin);
  }
  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > 20_000) return responseJson(413, { error: "payload_too_large" }, origin);

  try {
    const text = await request.text();
    if (text.length > 20_000) return responseJson(413, { error: "payload_too_large" }, origin);
    const input = JSON.parse(text) as Record<string, unknown>;
    if (!uuid(input.request_id)) return responseJson(400, { error: "invalid_request" }, origin);
    if (cleanText(input.website, 200)) return responseJson(400, { error: "invalid_request" }, origin);

    const rawEmail = cleanText(input.email, 254).toLowerCase();
    if (rawEmail && !validEmail(rawEmail)) return responseJson(400, { error: "invalid_email" }, origin);
    const name = cleanText(input.name, 120);
    const brand = cleanText(input.brand, 120);
    const deadline = cleanText(input.deadline, 120);
    const details = cleanText(input.details, 5000, true);
    const marketingRequested = input.marketing_opt_in === true && Boolean(rawEmail);
    const incomingServices = Array.isArray(input.services) ? input.services : [];
    if (incomingServices.length > 25) return responseJson(400, { error: "invalid_services" }, origin);
    const services: RequestData["services"] = [];
    for (const value of incomingServices) {
      if (!value || typeof value !== "object") return responseJson(400, { error: "invalid_services" }, origin);
      const item = value as Record<string, unknown>;
      const name = cleanText(item.name, 120);
      const service = CATALOG[name];
      const quantity = Number(item.quantity);
      if (!service || !Number.isInteger(quantity) || quantity < 1 || quantity > 25) {
        return responseJson(400, { error: "invalid_services" }, origin);
      }
      services.push({ name, category: service, quantity });
    }

    const data: RequestData = {
      name, brand, deadline, details, services,
      marketing_opt_in: marketingRequested,
    };
    const attribution = validatedAttribution(input.attribution);
    if (attribution) data.attribution = attribution;
    const remote = request.headers.get("cf-connecting-ip")
      || request.headers.get("x-real-ip")
      || request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
      || "unknown";
    const userAgent = cleanText(request.headers.get("user-agent"), 300);
    const key = secretKey();
    if (!key) return responseJson(503, { error: "quote_service_unavailable" }, origin);
    const rateKey = await sha256(key + "|" + remote + "|" + userAgent);
    const recordQuote = () => rpc("ms_quote_record", {
      p_request_id: input.request_id,
      p_email: rawEmail || null,
      p_data: data,
      p_rate_key: rateKey,
    });
    // A retry can arrive after a URL or consent change. Keep the first
    // attribution without weakening the DB's email and full payload check.
    const protocolValue = await recordQuote().catch(async (error: unknown) => {
      if (!(error instanceof Error) || error.message !== "request_mismatch") throw error;
      const prior = await rpc("ms_quote_get_request", { p_request_id: input.request_id });
      if (!Array.isArray(prior) || !prior[0]?.request_data) throw error;
      const initial = prior[0].request_data.attribution;
      if (initial) data.attribution = initial;
      else delete data.attribution;
      return recordQuote();
    });
    const protocol = typeof protocolValue === "string" ? protocolValue : "";
    if (!/^MS-[A-F0-9]{32}$/.test(protocol)) throw new Error("database_unavailable");

    const notifications = await processRequest(input.request_id);
    return responseJson(201, {
      saved: true,
      protocol,
      notifications,
      marketing: marketingRequested ? notifications.marketing || "pending" : "not_requested",
    }, origin);
  } catch (error) {
    return validationError(error, origin);
  }
});
