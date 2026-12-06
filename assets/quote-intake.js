(() => {
  const endpoint = "https://ktkikndmcsezuivfcsft.supabase.co/functions/v1/quote-intake";
  const sendButton = document.getElementById("sendBtn");
  const whatsappButton = document.getElementById("whatsappFallback");
  const retryButton = document.getElementById("retryQuote");
  const feedback = document.getElementById("quoteFeedback");
  if (!sendButton || !whatsappButton || !feedback) return;

  const emailInput = document.getElementById("clientEmail");
  const getValue = (id) => (document.getElementById(id)?.value || "").trim();
  let requestInProgress = false;
  let saved = false;

  function selectedServices() {
    return Array.from(document.querySelectorAll("#items .item")).map((element) => ({
      name: (element.querySelector("strong")?.textContent || "").trim(),
      quantity: Number(element.querySelector(".qty span")?.textContent || 1),
    })).filter((item) => item.name);
  }

  function makePayload() {
    const email = getValue("clientEmail").toLowerCase();
    return {
      name: getValue("clientName"),
      email,
      brand: getValue("brandName"),
      deadline: getValue("deadline"),
      details: getValue("details"),
      marketing_opt_in: Boolean(document.getElementById("marketingEmailOptIn")?.checked),
      services: selectedServices(),
      website: getValue("msWebsite"),
    };
  }

  async function fingerprint(payload) {
    const clean = { ...payload };
    delete clean.website;
    const bytes = new TextEncoder().encode(JSON.stringify(clean));
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(digest), (item) => item.toString(16).padStart(2, "0")).join("");
  }

  function storage() {
    try { return window.sessionStorage; } catch { return null; }
  }

  async function requestIdFor(payload) {
    const idStore = storage();
    const key = "ms.quote.request";
    const signature = await fingerprint(payload);
    let current = null;
    try { current = JSON.parse(idStore?.getItem(key) || "null"); } catch { current = null; }
    if (current && current.signature === signature && /^[0-9a-f-]{36}$/i.test(current.id || "")) {
      return current.id;
    }
    const id = crypto.randomUUID();
    try { idStore?.setItem(key, JSON.stringify({ id, signature })); } catch { /* Keep an in-memory attempt if storage is unavailable. */ }
    return id;
  }

  function setFeedback(message, state) {
    feedback.textContent = message;
    feedback.dataset.state = state || "";
  }

  function createWhatsappMessage(payload) {
    const lines = ["Olá! Quero conversar com a Mensagem Studio sobre um orçamento."];
    if (payload.services.length) {
      lines.push("", "SERVIÇOS:");
      for (const service of payload.services) lines.push("• " + service.name + " — " + service.quantity + "x");
    }
    if (payload.name) lines.push("", "Nome: " + payload.name);
    if (payload.brand) lines.push("Marca / empresa: " + payload.brand);
    if (payload.email) lines.push("E-mail para retorno: " + payload.email);
    if (payload.deadline) lines.push("Prazo desejado: " + payload.deadline);
    if (payload.details) lines.push("", "Detalhes: " + payload.details);
    if (!payload.services.length && !payload.name && !payload.brand && !payload.email && !payload.deadline && !payload.details) {
      lines.push("", "Ainda estou organizando as informações do meu projeto.");
    }
    lines.push("", "Os valores finais serão definidos após a análise do escopo.");
    return lines.join("\n");
  }

  function statusText(data) {
    const notices = data.notifications || {};
    const emailPending = notices.studio === "pending" || notices.studio === "review"
      || notices.customer === "pending" || notices.customer === "review";
    const marketingRequested = data.marketing === "confirmation_pending";
    const marketingNotConfigured = data.marketing === "not_configured";
    let message = "Recebemos seu pedido de orçamento nº " + data.protocol + ". Já estamos cuidando do seu atendimento. A confirmação não representa aprovação de preço.";
    if (emailPending) message += " O pedido foi salvo, mas uma notificação por e-mail está pendente de reenvio.";
    if (marketingRequested) message += " Para concluir sua inscrição em novidades, confirme no e-mail separado que você receberá.";
    if (marketingNotConfigured) message += " Não conseguimos iniciar sua inscrição em novidades; ela não foi concluída.";
    return message;
  }

  async function submitQuote() {
    if (requestInProgress) return;
    const payload = makePayload();
    if (payload.email && !emailInput.checkValidity()) {
      emailInput.reportValidity();
      setFeedback("Confira o endereço de e-mail ou deixe o campo em branco. Você também pode continuar pelo WhatsApp.", "error");
      return;
    }

    requestInProgress = true;
    sendButton.disabled = true;
    if (retryButton) retryButton.disabled = true;
    setFeedback("Enviando seu pedido com segurança…", "loading");
    try {
      const requestId = await requestIdFor(payload);
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, request_id: requestId }),
        cache: "no-store",
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || result.saved !== true || !/^MS-[A-F0-9]{32}$/.test(result.protocol || "")) {
        if (response.status === 429) {
          setFeedback("Aguarde um pouco antes de tentar novamente. Seu WhatsApp continua disponível.", "error");
        } else if (response.status === 400 && result.error === "invalid_email") {
          setFeedback("Confira o endereço de e-mail ou deixe o campo em branco. Seu WhatsApp continua disponível.", "error");
        } else {
          setFeedback("Não foi possível registrar o pedido agora. Nenhum protocolo foi confirmado. Tente novamente ou continue pelo WhatsApp.", "error");
        }
        return;
      }
      saved = true;
      setFeedback(statusText(result) + (payload.marketing_opt_in && !payload.email ? " Para confirmar a inscrição em novidades, informe um e-mail; seu orçamento foi enviado mesmo assim." : ""), "success");
      if (retryButton) {
        const notices = result.notifications || {};
        const retryable = [notices.studio, notices.customer].some((state) => state === "pending");
        retryButton.hidden = !retryable;
      }
      for (const id of ["clientName", "clientEmail", "brandName", "deadline", "details", "marketingEmailOptIn"]) {
        const control = document.getElementById(id);
        if (control) control.disabled = true;
      }
      sendButton.hidden = true;
      sendButton.setAttribute("aria-hidden", "true");
      window.MSAnalytics?.event("quote_submit", {
        service_count: payload.services.reduce((sum, item) => sum + item.quantity, 0),
        currency: "BRL",
        has_briefing: Boolean(payload.name || payload.brand || payload.deadline || payload.details),
      });
    } catch {
      setFeedback("Não foi possível confirmar o envio agora. Seu pedido não foi confirmado; tente novamente ou continue pelo WhatsApp.", "error");
    } finally {
      requestInProgress = false;
      if (!saved) sendButton.disabled = false;
      if (retryButton) retryButton.disabled = false;
    }
  }

  sendButton.onclick = submitQuote;
  if (retryButton) retryButton.onclick = submitQuote;
  whatsappButton.onclick = () => {
    const payload = makePayload();
    window.MSAnalytics?.event("whatsapp_click", { source: "quote_fallback" });
    try { window.MSGoogleAds?.trackWhatsApp(); } catch { /* WhatsApp remains available if analytics is blocked. */ }
    window.open(
      "https://wa.me/5541999999937?text=" + encodeURIComponent(createWhatsappMessage(payload)),
      "_blank",
      "noopener",
    );
  };

  if (emailInput) {
    emailInput.addEventListener("input", () => {
      if (emailInput.value && !emailInput.checkValidity()) {
        emailInput.setCustomValidity("Digite um e-mail válido ou deixe o campo em branco.");
      } else {
        emailInput.setCustomValidity("");
      }
    });
  }
})();