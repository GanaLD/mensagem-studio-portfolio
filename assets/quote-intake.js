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
  let savedQuote = null;
  const newQuote = document.getElementById("newQuote");
  const drawer = document.getElementById("drawer");
  const fields = ["clientName","clientEmail","brandName","deadline","details","marketingEmailOptIn","msAttributionConsent"];
  function syncLock() {
    const locked = requestInProgress || !!savedQuote;
    if (drawer) drawer.toggleAttribute("data-locked",locked);
    for (const id of fields) {
      const control = document.getElementById(id);
      if (control) control.disabled = locked;
    }
    for (const control of document.querySelectorAll("#items button, [data-add], [data-oferta-add], [data-ms-suggest]")) {
      control.disabled = locked;
    }
    if (newQuote) {
      newQuote.hidden = !savedQuote;
      newQuote.disabled = requestInProgress;
    }
  }
  if (newQuote) newQuote.onclick = () => {
    if (requestInProgress || !savedQuote) return;
    savedQuote = null;
    for (const id of fields) {
      const input = document.getElementById(id);
      if (input.type === "checkbox") input.checked = false;
      else input.value = "";
    }
    whatsappButton.hidden = true;
    whatsappButton.classList.remove("send");
    whatsappButton.textContent = "Falar diretamente no WhatsApp";
    if (retryButton) retryButton.hidden = true;
    sendButton.hidden = sendButton.disabled = false;
    sendButton.removeAttribute("aria-hidden");
    try { storage()?.removeItem("ms.quote.request"); } catch {}
    setFeedback("", "");
    syncLock();
    window.resetQuoteCart();
  };

  function selectedServices() {
    return Array.from(document.querySelectorAll("#items .item")).map((element) => ({
      name: (element.querySelector("strong")?.textContent || "").trim(),
      quantity: Number(element.querySelector(".qty span")?.textContent || 1),
    })).filter((item) => item.name);
  }

  // O serviço de orçamentos valida pelos nomes antigos destes três itens.
  // O site mostra o nome novo e envia o que o catálogo do servidor aceita.
  const INTAKE_NAMES = {
    "Modelo 3D de produto": "Modelo 3D Produto",
    "Pacote com 4 vídeos": "Pack 4 Vídeos",
    "Pacote com 4 Reels": "Pacote 4 Reels",
  };
  const intakePayload = (payload) => ({
    ...payload,
    services: payload.services.map((service) => ({ ...service, name: INTAKE_NAMES[service.name] || service.name })),
  });

  function makePayload() {
    const email = getValue("clientEmail").toLowerCase();
    let attribution;
    if (document.getElementById("msAttributionConsent")?.checked) {
      try { attribution = window.MSQuoteAttribution?.(); } catch { /* Attribution is optional. */ }
    }
    return {
      ...(attribution ? { attribution } : {}),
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
    // Changes to optional tracking must not turn a retry into another order.
    delete clean.attribution;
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
    const lines = [payload.services.length
      ? "Olá! Quero solicitar um orçamento na Mensagem Studio."
      : "Olá! Quero conversar com a Mensagem Studio sobre um orçamento."];
    if (payload.services.length) {
      const rows = Array.from(document.querySelectorAll("#items .item"));
      lines.push("", "SERVIÇOS:");
      for (const [index, service] of payload.services.entries()) {
        const price = (rows[index]?.querySelector("small")?.textContent || "").split(" · ").slice(1).join(" · ").trim();
        lines.push("• " + service.name + " — " + service.quantity + "x" + (price ? " — " + price : ""));
      }
      const estimate = document.getElementById("total")?.textContent?.trim();
      if (estimate) lines.push("", estimate);
    }
    if (payload.name) lines.push("", "Nome: " + payload.name);
    if (payload.brand) lines.push("Marca / empresa: " + payload.brand);
    if (payload.deadline) lines.push("Prazo desejado: " + payload.deadline);
    if (payload.details) lines.push("", "Detalhes: " + payload.details);
    if (!payload.services.length && !payload.name && !payload.brand && !payload.deadline && !payload.details) {
      lines.push("", "Ainda estou organizando as informações do meu projeto.");
    }
    lines.push("", "Os valores finais serão definidos após a análise do escopo.");
    return lines.join("\n");
  }

  function reserveWhatsApp() {
    try {
      const popup = window.open("", "_blank");
      if (popup) popup.opener = null;
      return popup;
    } catch { return null; }
  }

  function closeWhatsApp(popup) {
    try { if (popup && !popup.closed) popup.close(); } catch { /* No usable window. */ }
  }

  function openWhatsApp(message, protocol, popup, sameTab = false) {
    if ((!popup || popup.closed) && !sameTab) return false;
    const url = "https://wa.me/5541999999937?text=" + encodeURIComponent(message);
    try { window.MSAnalytics?.event("whatsapp_click", { source: protocol ? "quote_whatsapp" : "quote_fallback" }); } catch { /* Analytics cannot block contact. */ }
    try {
      if (popup && !popup.closed) popup.location.replace(url);
      else window.location.assign(url);
      return true;
    } catch {
      closeWhatsApp(popup);
      return false;
    }
  }

  function statusText(data) {
    const notices = data.notifications || {};
    const emailPending = notices.studio === "pending" || notices.studio === "review"
      || notices.customer === "pending" || notices.customer === "review";
    const marketingRequested = data.marketing === "confirmation_pending";
    const marketingNotConfigured = data.marketing === "not_configured";
    let message = "Pedido de orçamento nº " + data.protocol + " registrado. Para dar andamento, envie pelo WhatsApp a mensagem com os serviços e detalhes do seu projeto. O e-mail, se informado, é apenas a confirmação de recebimento, não a aprovação de preço.";
    if (emailPending) message += " O pedido foi salvo, mas uma notificação por e-mail está pendente de reenvio.";
    if (marketingRequested) message += " Para concluir sua inscrição em novidades, confirme no e-mail separado que você receberá.";
    if (marketingNotConfigured) message += " Não conseguimos iniciar sua inscrição em novidades; ela não foi concluída.";
    return message;
  }

  async function submitQuote(startWhatsApp) {
    if (requestInProgress) return;
    const payload = savedQuote?.payload || makePayload();
    if (payload.email && !emailInput.checkValidity()) {
      emailInput.reportValidity();
      setFeedback("Confira o endereço de e-mail ou deixe o campo em branco.", "error");
      return;
    }

    if (startWhatsApp && savedQuote) return;
    const message = savedQuote?.message || createWhatsappMessage(payload);
    const popup = startWhatsApp ? reserveWhatsApp() : null;
    const signal = globalThis.AbortSignal?.timeout?.(12000);
    let handedOff = false;
    requestInProgress = true;
    syncLock();
    whatsappButton.disabled = true;
    sendButton.disabled = true;
    if (retryButton) retryButton.disabled = true;
    setFeedback(startWhatsApp ? "Registrando seu pedido e preparando o WhatsApp…" : "Tentando reenviar as notificações…", "loading");
    try {
      const requestId = await requestIdFor(payload);
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...intakePayload(payload), request_id: requestId }),
        cache: "no-store",
        ...(signal ? { signal } : {}),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || result.saved !== true || !/^MS-[A-F0-9]{32}$/.test(result.protocol || "")) {
        if (savedQuote) {
          setFeedback("O pedido nº " + savedQuote.protocol + " continua registrado. Não foi possível reenviar as notificações agora. Para dar andamento, envie a mensagem pelo WhatsApp.", "error");
        } else if (response.status === 429) {
          setFeedback("Aguarde um pouco antes de tentar novamente. Seu WhatsApp continua disponível.", "error");
        } else if (response.status === 400 && result.error === "invalid_email") {
          setFeedback("Confira o endereço de e-mail ou deixe o campo em branco. Seu WhatsApp continua disponível.", "error");
        } else {
          setFeedback("Não foi possível registrar o pedido agora. Nenhum protocolo foi confirmado. Tente novamente ou continue pelo WhatsApp.", "error");
        }
        if (!savedQuote) whatsappButton.hidden = false;
        return;
      }
      savedQuote = { protocol: result.protocol, payload, message };
      whatsappButton.hidden = false;
      whatsappButton.classList?.add("send");
      whatsappButton.textContent = "Enviar meu pedido pelo WhatsApp";
      setFeedback(statusText(result) + (payload.marketing_opt_in && !payload.email ? " Para confirmar a inscrição em novidades, informe um e-mail; seu orçamento foi enviado mesmo assim." : ""), "success");
      if (retryButton) {
        const notices = result.notifications || {};
        const retryable = [notices.studio, notices.customer].some((state) => state === "pending");
        retryButton.hidden = !retryable;
      }
      sendButton.hidden = true;
      sendButton.setAttribute("aria-hidden", "true");
      if (startWhatsApp && (payload.services.length || payload.details || payload.email)) {
        // The request was persisted. Opening WhatsApp is a separate action.
        const marker = "ms.ga4.quote." + requestId;
        try {
          let recorded = false;
          try { recorded = storage()?.getItem(marker) === "1"; } catch {}
          if (!recorded && window.MSAnalytics?.event) {
            window.MSAnalytics?.event("quote_submit", {
              ...window.MSQuoteCampaign,
              service_count: payload.services.reduce((sum, item) => sum + item.quantity, 0),
              currency: "BRL",
              has_briefing: Boolean(payload.name || payload.brand || payload.deadline || payload.details),
            });
            storage()?.setItem(marker, "1");
          }
        } catch { /* Analytics cannot block contact. */ }
        try { window.MSGoogleAds?.trackSavedQuote(result.protocol); } catch { /* Contact works without Ads. */ }
      }
      if (startWhatsApp) handedOff = openWhatsApp(message, result.protocol, popup);
    } catch {
      if (!savedQuote) whatsappButton.hidden = false;
      setFeedback(savedQuote
        ? "O pedido nº " + savedQuote.protocol + " continua registrado. Não foi possível reenviar as notificações agora. Para dar andamento, envie a mensagem pelo WhatsApp."
        : "Não foi possível confirmar o registro agora. Tente novamente ou fale diretamente no WhatsApp.", "error");
    } finally {
      if (!handedOff) closeWhatsApp(popup);
      requestInProgress = false;
      syncLock();
      whatsappButton.disabled = false;
      if (!savedQuote) sendButton.disabled = false;
      if (startWhatsApp && savedQuote && !handedOff) whatsappButton.focus?.();
      if (retryButton) retryButton.disabled = false;
    }
  }

  sendButton.onclick = () => submitQuote(true);
  if (retryButton) retryButton.onclick = () => submitQuote(false);
  whatsappButton.onclick = () => {
    if (whatsappButton.disabled || whatsappButton.hidden) return;
    const popup = reserveWhatsApp();
    openWhatsApp(savedQuote?.message || createWhatsappMessage(makePayload()), savedQuote?.protocol, popup, true);
  };

  if (emailInput) {
    emailInput.addEventListener("input", () => {
      emailInput.setCustomValidity("");
      if (emailInput.value && !emailInput.checkValidity()) {
        emailInput.setCustomValidity("Digite um e-mail válido ou deixe o campo em branco.");
      }
    });
  }
})();
