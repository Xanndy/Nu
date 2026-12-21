const STORAGE_KEY = "nubank_ui_clone_state_v10";
    const CUSTOM_TEXTS_KEY = "nubank_ui_clone_texts_v10";

    const defaultState = {
      balance: 1518.58,
      invoice: 499.89,
      limitTotal: 500.00,
      investTotal: 49869.87,
      investGain: 6186.99,
      privacy: false,
      profilePhoto: "",
      caixinhas: [
        { name: "Reserva de emergência", amount: 18500.00 },
        { name: "Meta carro", amount: 12369.87 },
        { name: "Viagem", amount: 9000.00 },
        { name: "Longo prazo", amount: 10000.00 }
      ],
      tx: [
        { title: "Pix recebido", sub: "Exemplo", date: "Hoje", amount: 350.00, type: "in" },
        { title: "Supermercado", sub: "Crédito", date: "Ontem", amount: -189.40, type: "out" },
        { title: "Posto", sub: "Débito", date: "16 dez.", amount: -120.00, type: "out" }
      ]
    };

    function loadSavedState() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return structuredClone ? structuredClone(defaultState) : JSON.parse(JSON.stringify(defaultState));
        const parsed = JSON.parse(raw);
        return {
          ...defaultState,
          ...parsed,
          caixinhas: Array.isArray(parsed.caixinhas) ? parsed.caixinhas : defaultState.caixinhas,
          tx: Array.isArray(parsed.tx) ? parsed.tx : defaultState.tx
        };
      } catch (_) {
        return JSON.parse(JSON.stringify(defaultState));
      }
    }

    function loadCustomTexts() {
      try {
        const raw = localStorage.getItem(CUSTOM_TEXTS_KEY);
        const parsed = raw ? JSON.parse(raw) : {};
        return parsed && typeof parsed === "object" ? parsed : {};
      } catch (_) {
        return {};
      }
    }

    const state = loadSavedState();
    let customTexts = loadCustomTexts();

    function saveState() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch (_) {}
    }

    function saveCustomTexts() {
      try {
        localStorage.setItem(CUSTOM_TEXTS_KEY, JSON.stringify(customTexts));
      } catch (_) {}
    }

    function getTargetStorageKey(el) {
      if (!el) return null;
      if (el.id) return "id:" + el.id;
      const label = el.dataset?.editLabel || "";
      const pane = el.closest(".tab-pane")?.id || el.closest(".sheet")?.id || "root";
      const text = (el.textContent || "").trim().slice(0, 40);
      return `path:${pane}:${label}:${text}`;
    }

    const EDITABLE_TEXT_SELECTOR =
      ".card-title-sm, .status-pill-title, .status-pill-sub, .due-row span, .limit-text, " +
      ".loan-title, .loan-sub, .highlight-text, .section-title, .summary-label, .summary-big, .summary-sub, " +
      ".other-bank-row span, .discover-title, .discover-sub, .pix-title, .pix-action-label, .pix-badge, " +
      ".pix-protected-title, .pix-protected-sub, .pix-list-item span, .transfer-title, .transfer-label, " +
      ".transfer-section-title, .frequent-name, .frequent-bank, .contact-name, " +
      ".invest-title, .invest-total-label, .invest-total-val, .invest-gain-line, .invest-banner-text, " +
      ".invest-quick-label, .invest-item-sub, .invest-item-title, .invest-item-meta, .invest-section-title, " +
      ".invest-featured-rate, .invest-featured-sub, " +
      ".loans-title, .loans-sub-heading, .loans-col-label, .loans-col-val, .loans-boost-title, " +
      ".loans-boost-sub, .loans-catalog-title, .loans-catalog-sub, " +
      ".nucel-title, .nucel-sub, .nucel-price, .nucel-benefit-text, " +
      ".confirm-title, .confirm-recipient-name, .confirm-row-title, .confirm-row-sub, " +
      ".amount-label-sm, .amount-recipient, .amount-methods-title, .amount-method-title, .amount-method-sub, " +
      ".review-title, .review-val, .review-sub, .review-dest-name, .review-dest-bank, .review-row-label, .review-row-val, " +
      ".pin-title, .pin-sub, .done-title, .done-amount, .done-recipient-line, .done-meta-row span, .done-meta-row strong, " +
      ".done-protect-title, .done-protect-sub, .receipt-title, .receipt-date, .receipt-row span, .receipt-row strong, " +
      ".receipt-section, .receipt-legal";

    function getScopeKey(el) {
      const container = el.closest(".tab-pane, .pix-screen, .transfer-screen, .confirm-screen, .amount-screen, .pix-flow-screen, .sheet");
      return container?.id || "root";
    }

    function applyCustomTexts() {
      const candidates = document.querySelectorAll(EDITABLE_TEXT_SELECTOR);
      candidates.forEach((el) => {
        if (el.dataset.editKey || el.dataset.txEdit || el.classList.contains("static-zero")) return;
        const key = el.id ? "id:" + el.id : null;
        if (key && Object.prototype.hasOwnProperty.call(customTexts, key)) {
          el.innerHTML = customTexts[key];
        }
      });

      Object.entries(customTexts).forEach(([k, html]) => {
        if (!k.startsWith("entry:")) return;
        const parts = k.split(":");
        const scopeId = parts[1];
        const idx = Number(parts[2]);
        const orig = decodeURIComponent(parts.slice(3).join(":"));
        const scope = scopeId === "root" ? document : (document.getElementById(scopeId) || document);
        const els = Array.from(scope.querySelectorAll("span, strong, p, h3, div")).filter(
          node => !node.closest("button") && node.children.length === 0 && (node.textContent || "").trim() === orig
        );
        if (els[idx]) els[idx].innerHTML = html;
      });
    }

    function fmt(v, signed) {
      if (state.privacy) return "••••••";
      const s = Math.abs(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
      return signed ? (v >= 0 ? "+ " : "- ") + s : s;
    }

    let toastTimer = null;
    function showToast(msg) {
      const t = document.getElementById("toast");
      t.textContent = msg;
      t.classList.add("show");
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => t.classList.remove("show"), 2000);
    }

    function unlockWithDelay() {
      if (navigator.vibrate) navigator.vibrate([35, 25, 60]);
      unlock();
    }

    function unlock() {
      document.getElementById("lockScreen").classList.add("hidden");
    }

    function lock() {
      closeSheet();
      ["receiptPixScreen", "donePixScreen", "progressPixScreen", "pinPixScreen", "reviewPixScreen", "amountPixScreen", "confirmPixScreen", "transferScreen", "pixScreen"].forEach(id => {
        const el = document.getElementById(id);
        if (el) { el.classList.remove("open"); el.setAttribute("aria-hidden", "true"); }
      });
      document.getElementById("lockScreen").classList.remove("hidden");
    }

    const transferContacts = [
      { initials: "AA", name: "Alexandre Pedrozo Aguiar", bank: "Nubank" },
      { initials: "AR", name: "Adao Pereira Ribeiro", bank: "Conta Pix" },
      { initials: "AB", name: "Adriane Santos Brito", bank: "Conta Pix" }
    ];

    function openTransferScreen() {
      const el = document.getElementById("transferScreen");
      el.classList.add("open");
      el.setAttribute("aria-hidden", "false");
      document.getElementById("transferSearchInput").value = "";
      renderTransferContacts();
      document.querySelector(".transfer-scroll").scrollTop = 0;
    }

    function closeTransferScreen() {
      const el = document.getElementById("transferScreen");
      el.classList.remove("open");
      el.setAttribute("aria-hidden", "true");
    }

    function renderTransferContacts() {
      const q = (document.getElementById("transferSearchInput").value || "").trim().toLowerCase();
      const filtered = transferContacts.filter(c => c.name.toLowerCase().includes(q));
      document.getElementById("transferContactsList").innerHTML = filtered.map(c =>
        `<button class="contact-row" onclick="selectRecipient('${c.name.replace(/'/g, "\'")}', '${c.bank}')">
          <div class="contact-avatar">${c.initials}</div>
          <div class="contact-name">${c.name}</div>
        </button>`
      ).join("") || `<div style="padding:14px 0;color:#67666E;font-size:13.5px">Nenhum contato encontrado.</div>`;
    }

    function proceedTransferWithInput() {
      const val = (document.getElementById("transferSearchInput").value || "").trim();
      openConfirmPixScreen({ name: "ALEXANDRE PEDROZO AGUIAR", bank: "99PAY IP S.A.", key: val || "03096337020", keyType: detectKeyType(val || "03096337020") });
    }

    function selectRecipient(name, bank) {
      closeTransferScreen();
      const b = document.getElementById("sheetBody");
      b.innerHTML = `<h3 style="font-size:17px;font-weight:600;margin-bottom:4px">Transferir para ${name}</h3>
        <div style="font-size:12.5px;color:#666;margin-bottom:12px">${bank} · Saldo: ${fmt(state.balance)}</div>
        <input id="pDest" value="${name}" style="width:100%;padding:11px;border-radius:12px;border:1px solid #d4d4d8;margin-bottom:10px">
        <input id="pVal" type="number" step="0.01" placeholder="Valor R$" style="width:100%;padding:11px;border-radius:12px;border:1px solid #d4d4d8;margin-bottom:12px">
        <button onclick="sendPix()" style="width:100%;padding:13px;border-radius:999px;border:none;background:#820AD1;color:#fff;font-weight:600">Transferir agora</button>`;
      document.getElementById("backdrop").classList.add("open");
    }

    function openPixScreen() {
      const el = document.getElementById("pixScreen");
      el.classList.add("open");
      el.setAttribute("aria-hidden", "false");
      document.querySelector(".pix-scroll").scrollTop = 0;
    }

    function closePixScreen() {
      const el = document.getElementById("pixScreen");
      el.classList.remove("open");
      el.setAttribute("aria-hidden", "true");
    }

    let pendingRecipient = {
      name: "ALEXANDRE PEDROZO AGUIAR",
      bank: "99PAY IP S.A.",
      key: "03096337020",
      keyType: "CPF",
      saveContact: false
    };

    function getInitials(name) {
      const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
      if (!parts.length) return "AA";
      return ((parts[0][0] || "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
    }

    function detectKeyType(key) {
      const digits = String(key || "").replace(/\D/g, "");
      if (digits.length === 11) return "CPF";
      if (digits.length === 14) return "CNPJ";
      if (String(key || "").includes("@")) return "E-mail";
      return "Chave Pix";
    }

    function openConfirmPixScreen(data) {
      pendingRecipient = {
        name: (data.name || "ALEXANDRE PEDROZO AGUIAR").toUpperCase(),
        bank: data.bank || "99PAY IP S.A.",
        key: data.key || "03096337020",
        keyType: data.keyType || detectKeyType(data.key || "03096337020"),
        saveContact: false
      };
      document.getElementById("confirmAvatar").textContent = getInitials(pendingRecipient.name);
      document.getElementById("confirmName").textContent = pendingRecipient.name;
      document.getElementById("confirmBank").textContent = pendingRecipient.bank;
      document.getElementById("confirmKey").textContent = pendingRecipient.key;
      document.getElementById("confirmKeyType").textContent = pendingRecipient.keyType;
      const sw = document.getElementById("saveContactSwitch");
      sw.classList.remove("on");
      sw.setAttribute("aria-pressed", "false");
      const screen = document.getElementById("confirmPixScreen");
      screen.classList.add("open");
      screen.setAttribute("aria-hidden", "false");
      document.querySelector(".confirm-scroll").scrollTop = 0;
    }

    function closeConfirmPixScreen() {
      const screen = document.getElementById("confirmPixScreen");
      screen.classList.remove("open");
      screen.setAttribute("aria-hidden", "true");
    }

    function toggleSaveContactSwitch() {
      pendingRecipient.saveContact = !pendingRecipient.saveContact;
      const sw = document.getElementById("saveContactSwitch");
      sw.classList.toggle("on", pendingRecipient.saveContact);
      sw.setAttribute("aria-pressed", pendingRecipient.saveContact ? "true" : "false");
    }

    let selectedPaymentMethod = "conta";

    function getCreditLimitAvailable() {
      return Math.max(0, state.limitTotal - state.invoice);
    }

    function parseCurrencyText(str) {
      const digits = String(str || "").replace(/\D/g, "");
      if (!digits) return 0;
      return parseInt(digits, 10) / 100;
    }

    function formatAmountInput(input) {
      const val = parseCurrencyText(input.value);
      input.value = val.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
    }

    function selectPaymentMethod(method, btnEl) {
      selectedPaymentMethod = method;
      document.querySelectorAll(".amount-method-card").forEach(card => {
        card.classList.toggle("selected", card === btnEl || card.dataset.method === method);
      });
    }

    function refreshAmountScreenValues() {
      const creditAvail = getCreditLimitAvailable();
      const combined = state.balance + creditAvail;
      document.getElementById("amountRecipientName").textContent = pendingRecipient.name;
      document.getElementById("methodBalanceVal").innerHTML = `Atual: ${fmt(state.balance)}<br>Envio imediato`;
      document.getElementById("methodCreditVal").innerHTML = `Limite: ${fmt(creditAvail)}<br>Envio imediato`;
      document.getElementById("methodCombinedVal").innerHTML = `${fmt(combined)}<br>Envio imediato`;
    }

    function confirmRecipientAndOpenAmount() {
      closeConfirmPixScreen();
      selectedPaymentMethod = "conta";
      document.querySelectorAll(".amount-method-card").forEach(card => {
        card.classList.toggle("selected", card.dataset.method === "conta");
      });
      refreshAmountScreenValues();
      const inp = document.getElementById("amountPixInput");
      inp.value = "R$ 0,00";
      const screen = document.getElementById("amountPixScreen");
      screen.classList.add("open");
      screen.setAttribute("aria-hidden", "false");
      document.querySelector(".amount-scroll").scrollTop = 0;
    }

    function closeAmountPixScreen() {
      const screen = document.getElementById("amountPixScreen");
      screen.classList.remove("open");
      screen.setAttribute("aria-hidden", "true");
    }

    let pendingPixAmount = 0;
    let pinDigits = [];
    let lastPixTxId = "E18236120202612181556s158bacb651";
    let lastPixDateText = "18 DEZ 2026 - 13:02:05";

    function getPaymentMethodLabel(method) {
      if (method === "credito") return "Crédito Nubank";
      if (method === "combinado") return "Saldo + Crédito combinados";
      return "Conta Nubank";
    }

    function submitAmountPix() {
      const val = parseCurrencyText(document.getElementById("amountPixInput").value);
      if (!val || val <= 0) {
        return showToast("Digite um valor maior que R$ 0,00");
      }
      const creditAvail = getCreditLimitAvailable();
      if (selectedPaymentMethod === "conta" && val > state.balance) {
        return showToast("Saldo insuficiente na Conta Nubank");
      }
      if (selectedPaymentMethod === "credito" && val > creditAvail) {
        return showToast("Limite insuficiente no Crédito Nubank");
      }
      if (selectedPaymentMethod === "combinado" && val > state.balance + creditAvail) {
        return showToast("Saldo + crédito insuficientes");
      }
      pendingPixAmount = val;
      const fmtVal = val.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
      document.getElementById("reviewAmountVal").textContent = fmtVal;
      document.getElementById("reviewTotalVal").textContent = fmtVal;
      document.getElementById("reviewSourceVal").textContent = getPaymentMethodLabel(selectedPaymentMethod);
      document.getElementById("reviewDestName").textContent = pendingRecipient.name;
      document.getElementById("reviewDestBank").textContent = pendingRecipient.bank;
      document.getElementById("reviewDestKey").textContent = pendingRecipient.key;
      const screen = document.getElementById("reviewPixScreen");
      screen.classList.add("open");
      screen.setAttribute("aria-hidden", "false");
      document.querySelector("#reviewPixScreen .pix-flow-scroll").scrollTop = 0;
    }

    function closeReviewPixScreen() {
      const screen = document.getElementById("reviewPixScreen");
      screen.classList.remove("open");
      screen.setAttribute("aria-hidden", "true");
    }

    function backToAmountFromReview() {
      closeReviewPixScreen();
      refreshAmountScreenValues();
    }

    function renderPinDots() {
      for (let i = 0; i < 4; i++) {
        const d = document.getElementById("pinDot" + i);
        if (d) d.classList.toggle("filled", i < pinDigits.length);
      }
    }

    function openPinPixScreen() {
      pinDigits = [];
      renderPinDots();
      const screen = document.getElementById("pinPixScreen");
      screen.classList.add("open");
      screen.setAttribute("aria-hidden", "false");
    }

    function closePinPixScreen() {
      const screen = document.getElementById("pinPixScreen");
      screen.classList.remove("open");
      screen.setAttribute("aria-hidden", "true");
    }

    function pressPinKey(ch) {
      if (ch === ".-") return;
      if (pinDigits.length >= 4) return;
      pinDigits.push(ch);
      renderPinDots();
      if (pinDigits.length === 4) {
        setTimeout(() => confirmPinPix(), 180);
      }
    }

    function pressPinBackspace() {
      pinDigits.pop();
      renderPinDots();
    }

    function confirmPinPix() {
      if (pinDigits.length < 4) return showToast("Digite os 4 dígitos da senha");
      const val = pendingPixAmount;
      const creditAvail = getCreditLimitAvailable();
      if (selectedPaymentMethod === "conta") {
        state.balance = Math.max(0, state.balance - val);
      } else if (selectedPaymentMethod === "credito") {
        state.invoice += val;
      } else {
        const fromBal = Math.min(state.balance, val);
        state.balance -= fromBal;
        state.invoice += (val - fromBal);
      }
      state.tx.unshift({
        title: "Pix enviado",
        sub: pendingRecipient.name,
        date: "Hoje",
        amount: -val,
        type: "out"
      });
      saveState();

    let statementMode = "use";
    let statementFilter = "all";
    function openStatementScreen() {
      const el = document.getElementById("statementScreen");
      if (!el) return;
      el.classList.add("open");
      el.setAttribute("aria-hidden", "false");
      renderStatementList();
    }
    function closeStatementScreen() {
      const el = document.getElementById("statementScreen");
      if (!el) return;
      el.classList.remove("open");
      el.setAttribute("aria-hidden", "true");
    }
    function switchStatementMode(mode) {
      statementMode = mode === "save" ? "save" : "use";
      document.getElementById("stmtTabUse")?.classList.toggle("active", statementMode === "use");
      document.getElementById("stmtTabSave")?.classList.toggle("active", statementMode === "save");
      const stmtBal = document.getElementById("stmtBalanceVal");
      if (stmtBal) stmtBal.textContent = statementMode === "save" ? fmt(state.investTotal) : fmt(state.balance);
    }
    function setStatementFilter(filter, btn) {
      statementFilter = filter;
      document.querySelectorAll(".statement-filter-chip").forEach(c => c.classList.toggle("active", c === btn));
      renderStatementList();
    }
    function toggleTxDirection(index, event) {
      if (event) event.stopPropagation();
      const item = state.tx[index];
      if (!item) return;
      item.type = item.type === "in" ? "out" : "in";
      item.amount = item.type === "in" ? Math.abs(item.amount) : -Math.abs(item.amount);
      saveState();
      renderStatementList();
      showToast(item.type === "in" ? "Marcado como recebido" : "Marcado como enviado");
    }
    function renderStatementList() {
      const container = document.getElementById("statementTxGroups");
      if (!container) return;
      const q = (document.getElementById("stmtSearchInput")?.value || "").trim().toLowerCase();
      const entries = state.tx
        .map((item, idx) => ({ item, idx }))
        .filter(({ item }) => {
          if (statementFilter !== "all" && item.type !== statementFilter) return false;
          if (!q) return true;
          return (item.title || "").toLowerCase().includes(q) || (item.sub || "").toLowerCase().includes(q);
        });
      if (!entries.length) {
        container.innerHTML = `<div style="padding:18px 0;color:#67666E;font-size:13.5px;text-align:center">Nenhuma transação encontrada.</div>`;
        return;
      }
      const grouped = new Map();
      entries.forEach(entry => {
        const label = entry.item.date || "Hoje";
        if (!grouped.has(label)) grouped.set(label, []);
        grouped.get(label).push(entry);
      });
      let outHtml = "";
      grouped.forEach((items, label) => {
        outHtml += `<div class="statement-date-label">${label}</div>`;
        outHtml += items.map(({ item, idx }) => {
          const isIn = item.type === "in";
          const valStr = state.privacy ? "••••••" : (isIn ? "+ " : "") + fmt(Math.abs(item.amount));
          return `<div class="tx-row">
            <div class="tx-left">
              <button type="button" class="tx-icon-box" onclick="handleTxIconMultiClick(${idx}, event)" aria-label="3 cliques alternam enviado/recebido; 6 cliques excluem">${isIn ? "&#8593;" : "&#8595;"}</button>
              <div style="min-width:0">
                <div class="tx-title" data-tx-edit="tx-title" data-idx="${idx}">${item.title}</div>
                <div class="tx-meta"><span data-tx-edit="tx-sub" data-idx="${idx}">${item.sub || "Pix"}</span></div>
              </div>
            </div>
            <div class="tx-right">
              <span class="tx-amount ${isIn ? "in" : ""}" data-tx-edit="tx-amount" data-idx="${idx}">${valStr}</span>
              <button type="button" class="tx-toggle-btn ${isIn ? "in" : ""}" onclick="toggleTxDirection(${idx}, event)">${isIn ? "Recebido" : "Enviado"}</button>
            </div>
          </div>`;
        }).join("");
      });
      container.innerHTML = outHtml;
    }
    function openNewTxSheet() {
      const b = document.getElementById("sheetBody");
      b.innerHTML = `<h3 style="font-size:17px;font-weight:600;margin-bottom:10px">Novo lançamento</h3>
        <input id="newTxTitle" placeholder="Nome" style="width:100%;padding:11px;border-radius:12px;border:1px solid #d4d4d8;margin-bottom:8px">
        <input id="newTxSub" value="Agora · Pix" style="width:100%;padding:11px;border-radius:12px;border:1px solid #d4d4d8;margin-bottom:8px">
        <input id="newTxDate" value="Hoje" style="width:100%;padding:11px;border-radius:12px;border:1px solid #d4d4d8;margin-bottom:8px">
        <input id="newTxAmount" type="number" step="0.01" placeholder="Valor R$" style="width:100%;padding:11px;border-radius:12px;border:1px solid #d4d4d8;margin-bottom:8px">
        <select id="newTxType" style="width:100%;padding:11px;border-radius:12px;border:1px solid #d4d4d8;margin-bottom:12px">
          <option value="out">Enviado</option><option value="in">Recebido</option>
        </select>
        <button onclick="addNewTx()" style="width:100%;padding:13px;border-radius:999px;border:none;background:#820AD1;color:#fff;font-weight:600">Adicionar</button>`;
      document.getElementById("backdrop").classList.add("open");
    }
    function addNewTx() {
      const title = (document.getElementById("newTxTitle").value || "").trim() || "Movimentação Pix";
      const sub = (document.getElementById("newTxSub").value || "").trim() || "Agora · Pix";
      const date = (document.getElementById("newTxDate").value || "").trim() || "Hoje";
      const amount = Math.abs(parseFloat(document.getElementById("newTxAmount").value) || 0);
      const type = document.getElementById("newTxType").value === "in" ? "in" : "out";
      if (!amount) return showToast("Informe um valor");
      state.tx.unshift({ title, sub, date, amount: type === "in" ? amount : -amount, type });
      saveState();
      renderStatementList();
      closeSheet();
      showToast("Lançamento adicionado");
    }

    const origRender = render;
    render = function() { origRender(); const sb = document.getElementById('stmtBalanceVal'); if (sb) sb.textContent = statementMode === 'save' ? fmt(state.investTotal) : fmt(state.balance); renderStatementList(); };
    render();
      closePinPixScreen();
      closeReviewPixScreen();
      closeAmountPixScreen();
      closeTransferScreen();
      closePixScreen();
      runTransferProgressFlow(val);
    }

    function runTransferProgressFlow(val) {
      const screen = document.getElementById("progressPixScreen");
      const s1 = document.getElementById("progressStep1");
      const s2 = document.getElementById("progressStep2");
      const s3 = document.getElementById("progressStep3");
      const bar = document.getElementById("progressFillBar");

      s1.style.display = "block";
      s1.className = "progress-step-label";
      s2.style.display = "none";
      s3.style.display = "none";
      bar.style.width = "28%";
      screen.classList.add("open");
      screen.setAttribute("aria-hidden", "false");

      setTimeout(() => {
        s1.className = "progress-step-label done";
        s2.style.display = "block";
        bar.style.width = "64%";
      }, 650);

      setTimeout(() => {
        s1.style.display = "none";
        s2.style.display = "none";
        s3.style.display = "block";
        bar.style.width = "100%";
      }, 1350);

      setTimeout(() => {
        screen.classList.remove("open");
        screen.setAttribute("aria-hidden", "true");
        openDonePixScreen(val);
      }, 1950);
    }

    function openDonePixScreen(val) {
      const fmtVal = val.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
      const now = new Date();
      const months = ["JAN","FEV","MAR","ABR","MAI","JUN","JUL","AGO","SET","OUT","NOV","DEZ"];
      const pad = n => String(n).padStart(2, "0");
      lastPixDateText = `${pad(now.getDate())} ${months[now.getMonth()]} ${now.getFullYear()} - ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
      function generateRandomTxId() {
        const chars = "0123456789abcdef";
        const randHex = (len) => {
          let out = "";
          if (window.crypto && window.crypto.getRandomValues) {
            const arr = new Uint8Array(len);
            window.crypto.getRandomValues(arr);
            for (let i = 0; i < len; i++) out += chars[arr[i] % chars.length];
            return out;
          }
          for (let i = 0; i < len; i++) out += chars[Math.floor(Math.random() * chars.length)];
          return out;
        };
        const prefix = "18236120";
        const stamp = `${now.getFullYear()}${pad(now.getMonth()+1)}${pad(now.getDate())}${pad(now.getHours())}${pad(now.getMinutes())}`;
        const suffix = randHex(11);
        return `E${prefix}${stamp}${randHex(1)}${suffix}`.slice(0, 32);
      }
      lastPixTxId = generateRandomTxId();

      document.getElementById("doneAmountVal").textContent = fmtVal;
      document.getElementById("doneDestName").innerHTML = "Para <strong>" + pendingRecipient.name + "</strong>";
      document.getElementById("doneBankVal").textContent = pendingRecipient.bank;

      document.getElementById("receiptDateVal").textContent = lastPixDateText;
      document.getElementById("receiptAmountVal").textContent = fmtVal;
      document.getElementById("receiptDestName").textContent = pendingRecipient.name;
      const rawKey = String(pendingRecipient.key || ""); const cleanDigits = rawKey.replace(/\D/g, ""); document.getElementById("receiptDestKey").textContent = cleanDigits.length === 11 ? ("•••." + cleanDigits.slice(3, 6) + "." + cleanDigits.slice(6, 9) + "-••") : rawKey;
      document.getElementById("receiptDestBank").textContent = pendingRecipient.bank;
      document.getElementById("receiptOriginInst").textContent = selectedPaymentMethod === "credito" ? "NU CRÉDITO - IP" : "NU PAGAMENTOS - IP";
      document.getElementById("receiptTxId").textContent = lastPixTxId;

      const screen = document.getElementById("donePixScreen");
      screen.classList.add("open");
      screen.setAttribute("aria-hidden", "false");
      document.querySelector("#donePixScreen .pix-flow-scroll").scrollTop = 0;
    }

    function openReceiptPixScreen() {
      const screen = document.getElementById("receiptPixScreen");
      screen.classList.add("open");
      screen.setAttribute("aria-hidden", "false");
      document.querySelector("#receiptPixScreen .pix-flow-scroll").scrollTop = 0;
    }



    function wrapCanvasText(ctx, text, maxWidth) {
      const words = String(text || "").split(/\s+/).filter(Boolean);
      const lines = [];
      let current = "";
      for (const word of words) {
        const test = current ? current + " " + word : word;
        if (ctx.measureText(test).width <= maxWidth) {
          current = test;
        } else {
          if (current) lines.push(current);
          current = word;
        }
      }
      if (current) lines.push(current);
      return lines.length ? lines : [""];
    }


    function buildReceiptJpgBlob() {
      const dateTxt = document.getElementById("receiptDateVal")?.textContent || lastPixDateText || "18 DEZ 2026 - 13:02:05";
      const amountTxt = document.getElementById("receiptAmountVal")?.textContent || "R$ 0,01";
      const destName = document.getElementById("receiptDestName")?.textContent || pendingRecipient.name || "ALEXANDRE PEDROZO AGUIAR";
      const destKey = document.getElementById("receiptDestKey")?.textContent || "•••.963.370-••";
      const destBank = document.getElementById("receiptDestBank")?.textContent || pendingRecipient.bank || "99PAY IP S.A.";
      const originInst = document.getElementById("receiptOriginInst")?.textContent || "NU PAGAMENTOS - IP";
      const txId = document.getElementById("receiptTxId")?.textContent || lastPixTxId || "E18236120202612181556s158bacb651";

      const width = 540;
      const height = 1280;
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");

      const fontStack = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

      // Fundo branco nas seções superiores e cinza-lavanda no rodapé legal
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, width, 868);
      ctx.fillStyle = "#E6E4EC";
      ctx.fillRect(0, 868, width, height - 868);

      // Marca "nu" com círculo check no canto inferior direito (idêntica ao print)
      ctx.save();
      ctx.fillStyle = "#141416";
      ctx.font = "900 36px " + fontStack;
      ctx.textBaseline = "alphabetic";
      ctx.fillText("nu", 30, 58);
      const nuWidth = ctx.measureText("nu").width;

      const badgeX = 30 + nuWidth + 8;
      const badgeY = 61;
      const badgeR = 10.5;
      ctx.beginPath();
      ctx.arc(badgeX, badgeY, badgeR, 0, Math.PI * 2);
      ctx.fillStyle = "#6E6D75";
      ctx.fill();

      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 2.3;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(badgeX - 4.6, badgeY + 0.3);
      ctx.lineTo(badgeX - 1.3, badgeY + 3.6);
      ctx.lineTo(badgeX + 5.2, badgeY - 3.2);
      ctx.stroke();
      ctx.restore();

      // Título
      ctx.fillStyle = "#141416";
      ctx.font = "700 36px " + fontStack;
      ctx.fillText("Comprovante de", 30, 148);
      ctx.fillText("transferência", 30, 190);

      // Data e hora
      ctx.fillStyle = "#66656D";
      ctx.font = "400 18.5px " + fontStack;
      ctx.fillText(dateTxt, 30, 232);

      function drawField(label, value, yPos, valueWeight = "400") {
        ctx.fillStyle = "#141416";
        ctx.font = "500 18px " + fontStack;
        ctx.textAlign = "left";
        ctx.fillText(label, 30, yPos);

        ctx.fillStyle = "#141416";
        ctx.font = valueWeight + " 18px " + fontStack;
        ctx.textAlign = "right";
        ctx.fillText(value, width - 30, yPos);
        ctx.textAlign = "left";
      }

      drawField("Valor", amountTxt, 302, "400");
      drawField("Tipo de transferência", "Pix", 364, "400");

      // Destino
      ctx.fillStyle = "#6E6D75";
      ctx.font = "500 17.5px " + fontStack;
      ctx.fillText("Destino", 30, 456);

      drawField("Nome", destName, 514, "400");
      drawField("CPF", destKey, 574, "400");
      drawField("Instituição", destBank, 634, "400");

      // Origem
      ctx.fillStyle = "#6E6D75";
      ctx.font = "500 17.5px " + fontStack;
      ctx.fillText("Origem", 30, 728);

      drawField("Nome", "Alexandre Pedrozo Aguiar", 786, "400");
      drawField("Instituição", originInst, 846, "400");
      // CPF de origem na transição do bloco
      ctx.fillStyle = "#141416";
      ctx.font = "500 18px " + fontStack;
      ctx.fillText("CPF", 30, 906);
      ctx.fillStyle = "#141416";
      ctx.font = "400 18px " + fontStack;
      ctx.textAlign = "right";
      ctx.fillText("•••.963.370-••", width - 30, 906);
      ctx.textAlign = "left";

      // Bloco legal inferior
      let y = 986;
      ctx.fillStyle = "#1C1C20";
      ctx.font = "600 17.5px " + fontStack;
      ctx.fillText("Nu Pagamentos S.A. - Instituição de", 30, y);
      y += 23;
      ctx.fillText("Pagamento", 30, y);
      y += 30;
      ctx.fillText("CNPJ 18.236.120/0001-58", 30, y);

      y += 42;
      ctx.fillStyle = "#1C1C20";
      ctx.font = "600 17px " + fontStack;
      ctx.fillText("ID da transação:", 30, y);
      y += 25;
      ctx.font = "700 16.5px " + fontStack;
      const txLines = wrapCanvasText(ctx, txId, width - 60);
      txLines.forEach((line) => {
        ctx.fillText(line, 30, y);
        y += 23;
      });

      ctx.fillStyle = "#5B5A62";
      ctx.font = "400 16.5px " + fontStack;
      const helpLines = wrapCanvasText(ctx, "Estamos aqui para ajudar se você tiver alguma dúvida.", width - 60);
      helpLines.forEach((line) => {
        ctx.fillText(line, 30, y);
        y += 22;
      });

      y += 18;
      ctx.fillStyle = "#820AD1";
      ctx.font = "600 17px " + fontStack;
      ctx.fillText("Me ajuda →", 30, y);

      y += 46;
      ctx.fillStyle = "#5B5A62";
      ctx.font = "400 15.5px " + fontStack;
      const ombudsLines = wrapCanvasText(
        ctx,
        "Ouvidoria: 0800 887 0463 ou demais canais em nubank.com.br/contatos#ouvidoria (Atendimento das 8h às 18h em dias úteis).",
        width - 60
      );
      ombudsLines.forEach((line) => {
        ctx.fillText(line, 30, y);
        y += 21;
      });

      return new Promise((resolve) => {
        canvas.toBlob((blob) => resolve(blob), "image/jpeg", 0.94);
      });
    }

    async function shareReceiptJpg() {
      const blob = await buildReceiptJpgBlob();
      if (!blob) {
        showToast("Falha ao gerar JPG");
        return;
      }
      const fileName = "comprovante-pix-" + Date.now() + ".jpg";
      try {
        if (typeof File !== "undefined" && navigator.canShare) {
          const file = new File([blob], fileName, { type: "image/jpeg" });
          if (navigator.canShare({ files: [file] }) && navigator.share) {
            await navigator.share({
              title: "Comprovante de transferência Pix",
              text: "Comprovante de transferência Pix em JPG",
              files: [file]
            });
            showToast("JPG compartilhado");
            return;
          }
        }
      } catch (err) {
        if (err && err.name === "AbortError") {
          showToast("Compartilhamento cancelado");
          return;
        }
      }

      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      showToast("JPG gerado e baixado");
    }

    function finishPixFlowToHome() {
      ["receiptPixScreen", "donePixScreen", "progressPixScreen", "pinPixScreen", "reviewPixScreen", "amountPixScreen", "confirmPixScreen", "transferScreen", "pixScreen"].forEach(id => {
        const el = document.getElementById(id);
        if (el) {
          el.classList.remove("open");
          el.setAttribute("aria-hidden", "true");
        }
      });
      switchTab("home");
      showToast("Transferência concluída");
    }

    function submitPixQuick() {
      const raw = (document.getElementById("pixQuickInput").value || "").trim();
      if (!raw) {
        openConfirmPixScreen({
          name: "ALEXANDRE PEDROZO AGUIAR",
          bank: "99PAY IP S.A.",
          key: "03096337020",
          keyType: "CPF"
        });
        return;
      }
      const digits = raw.replace(/\D/g, "");
      const isKeyOnly = digits.length === 11 || digits.length === 14 || raw.includes("@");
      if (isKeyOnly) {
        openConfirmPixScreen({
          name: "ALEXANDRE PEDROZO AGUIAR",
          bank: "99PAY IP S.A.",
          key: raw,
          keyType: detectKeyType(raw)
        });
        return;
      }
      openConfirmPixScreen({
        name: "ALEXANDRE PEDROZO AGUIAR",
        bank: "99PAY IP S.A.",
        key: raw,
        keyType: detectKeyType(raw)
      });
    }

    function resetSavedData() {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(CUSTOM_TEXTS_KEY);
      location.reload();
    }
    function togglePrivacy() {
      state.privacy = !state.privacy;

    let statementMode = "use";
    let statementFilter = "all";
    function openStatementScreen() {
      const el = document.getElementById("statementScreen");
      if (!el) return;
      el.classList.add("open");
      el.setAttribute("aria-hidden", "false");
      renderStatementList();
    }
    function closeStatementScreen() {
      const el = document.getElementById("statementScreen");
      if (!el) return;
      el.classList.remove("open");
      el.setAttribute("aria-hidden", "true");
    }
    function switchStatementMode(mode) {
      statementMode = mode === "save" ? "save" : "use";
      document.getElementById("stmtTabUse")?.classList.toggle("active", statementMode === "use");
      document.getElementById("stmtTabSave")?.classList.toggle("active", statementMode === "save");
      const stmtBal = document.getElementById("stmtBalanceVal");
      if (stmtBal) stmtBal.textContent = statementMode === "save" ? fmt(state.investTotal) : fmt(state.balance);
    }
    function setStatementFilter(filter, btn) {
      statementFilter = filter;
      document.querySelectorAll(".statement-filter-chip").forEach(c => c.classList.toggle("active", c === btn));
      renderStatementList();
    }
    function toggleTxDirection(index, event) {
      if (event) event.stopPropagation();
      const item = state.tx[index];
      if (!item) return;
      item.type = item.type === "in" ? "out" : "in";
      item.amount = item.type === "in" ? Math.abs(item.amount) : -Math.abs(item.amount);
      saveState();
      renderStatementList();
      showToast(item.type === "in" ? "Marcado como recebido" : "Marcado como enviado");
    }
    function renderStatementList() {
      const container = document.getElementById("statementTxGroups");
      if (!container) return;
      const q = (document.getElementById("stmtSearchInput")?.value || "").trim().toLowerCase();
      const entries = state.tx
        .map((item, idx) => ({ item, idx }))
        .filter(({ item }) => {
          if (statementFilter !== "all" && item.type !== statementFilter) return false;
          if (!q) return true;
          return (item.title || "").toLowerCase().includes(q) || (item.sub || "").toLowerCase().includes(q);
        });
      if (!entries.length) {
        container.innerHTML = `<div style="padding:18px 0;color:#67666E;font-size:13.5px;text-align:center">Nenhuma transação encontrada.</div>`;
        return;
      }
      const grouped = new Map();
      entries.forEach(entry => {
        const label = entry.item.date || "Hoje";
        if (!grouped.has(label)) grouped.set(label, []);
        grouped.get(label).push(entry);
      });
      let outHtml = "";
      grouped.forEach((items, label) => {
        outHtml += `<div class="statement-date-label">${label}</div>`;
        outHtml += items.map(({ item, idx }) => {
          const isIn = item.type === "in";
          const valStr = state.privacy ? "••••••" : (isIn ? "+ " : "") + fmt(Math.abs(item.amount));
          return `<div class="tx-row">
            <div class="tx-left">
              <button type="button" class="tx-icon-box" onclick="handleTxIconMultiClick(${idx}, event)" aria-label="3 cliques alternam enviado/recebido; 6 cliques excluem">${isIn ? "&#8593;" : "&#8595;"}</button>
              <div style="min-width:0">
                <div class="tx-title" data-tx-edit="tx-title" data-idx="${idx}">${item.title}</div>
                <div class="tx-meta"><span data-tx-edit="tx-sub" data-idx="${idx}">${item.sub || "Pix"}</span></div>
              </div>
            </div>
            <div class="tx-right">
              <span class="tx-amount ${isIn ? "in" : ""}" data-tx-edit="tx-amount" data-idx="${idx}">${valStr}</span>
              <button type="button" class="tx-toggle-btn ${isIn ? "in" : ""}" onclick="toggleTxDirection(${idx}, event)">${isIn ? "Recebido" : "Enviado"}</button>
            </div>
          </div>`;
        }).join("");
      });
      container.innerHTML = outHtml;
    }
    function openNewTxSheet() {
      const b = document.getElementById("sheetBody");
      b.innerHTML = `<h3 style="font-size:17px;font-weight:600;margin-bottom:10px">Novo lançamento</h3>
        <input id="newTxTitle" placeholder="Nome" style="width:100%;padding:11px;border-radius:12px;border:1px solid #d4d4d8;margin-bottom:8px">
        <input id="newTxSub" value="Agora · Pix" style="width:100%;padding:11px;border-radius:12px;border:1px solid #d4d4d8;margin-bottom:8px">
        <input id="newTxDate" value="Hoje" style="width:100%;padding:11px;border-radius:12px;border:1px solid #d4d4d8;margin-bottom:8px">
        <input id="newTxAmount" type="number" step="0.01" placeholder="Valor R$" style="width:100%;padding:11px;border-radius:12px;border:1px solid #d4d4d8;margin-bottom:8px">
        <select id="newTxType" style="width:100%;padding:11px;border-radius:12px;border:1px solid #d4d4d8;margin-bottom:12px">
          <option value="out">Enviado</option><option value="in">Recebido</option>
        </select>
        <button onclick="addNewTx()" style="width:100%;padding:13px;border-radius:999px;border:none;background:#820AD1;color:#fff;font-weight:600">Adicionar</button>`;
      document.getElementById("backdrop").classList.add("open");
    }
    function addNewTx() {
      const title = (document.getElementById("newTxTitle").value || "").trim() || "Movimentação Pix";
      const sub = (document.getElementById("newTxSub").value || "").trim() || "Agora · Pix";
      const date = (document.getElementById("newTxDate").value || "").trim() || "Hoje";
      const amount = Math.abs(parseFloat(document.getElementById("newTxAmount").value) || 0);
      const type = document.getElementById("newTxType").value === "in" ? "in" : "out";
      if (!amount) return showToast("Informe um valor");
      state.tx.unshift({ title, sub, date, amount: type === "in" ? amount : -amount, type });
      saveState();
      renderStatementList();
      closeSheet();
      showToast("Lançamento adicionado");
    }

    const origRender = render;
    render = function() { origRender(); const sb = document.getElementById('stmtBalanceVal'); if (sb) sb.textContent = statementMode === 'save' ? fmt(state.investTotal) : fmt(state.balance); renderStatementList(); };
    render();
    }


    function switchLoansSubtab(mode) {
      const isContract = mode !== "track";
      document.getElementById("loansTabContract")?.classList.toggle("active", isContract);
      document.getElementById("loansTabTrack")?.classList.toggle("active", !isContract);
      const cView = document.getElementById("loansContractView");
      const tView = document.getElementById("loansTrackView");
      if (cView) cView.style.display = isContract ? "block" : "none";
      if (tView) tView.style.display = isContract ? "none" : "block";
    }

    function switchTab(name) {
      closePixScreen();
      document.querySelectorAll(".tab-pane").forEach(p => p.classList.remove("active"));
      document.getElementById("tab-" + name).classList.add("active");
      document.querySelectorAll(".nav-btn").forEach(b => b.classList.toggle("active", b.dataset.nav === name));
      document.getElementById("scrollArea").scrollTop = 0;
    }

    function render() {
      const avail = Math.max(0, state.limitTotal - state.invoice);
      document.getElementById("balanceVal").textContent = fmt(state.balance);
      document.getElementById("invoiceVal").textContent = fmt(state.invoice);
      document.getElementById("limitVal").textContent = fmt(avail);
      document.getElementById("limitFill").style.width = Math.min(100, (state.invoice / state.limitTotal) * 100) + "%";
      document.getElementById("investSumVal").textContent = fmt(state.investTotal);
      document.getElementById("investGainVal").textContent = fmt(state.investGain, true);
      document.getElementById("investTabTotal").textContent = fmt(state.investTotal);
      document.getElementById("investTabGain").textContent = fmt(state.investGain);
      const cGain = document.getElementById("investCaixinhasGain");
      if (cGain) cGain.textContent = fmt(state.investGain);
      document.querySelectorAll(".static-zero").forEach(el => el.textContent = fmt(0));
      renderProfileAvatar();
      applyCustomTexts();
    }

    function renderProfileAvatar() {
      const img = document.getElementById("profileAvatarImg");
      const icon = document.getElementById("profilePlaceholderIcon");
      if (!img || !icon) return;
      if (state.profilePhoto) {
        img.src = state.profilePhoto;
        img.style.display = "block";
        icon.style.display = "none";
      } else {
        img.removeAttribute("src");
        img.style.display = "none";
        icon.style.display = "block";
      }
    }

    function triggerProfilePhotoPicker() {
      const inp = document.getElementById("profilePhotoInput");
      if (inp) {
        inp.value = "";
        inp.click();
      }
    }

    let cropState = {
      src: "",
      naturalW: 1,
      naturalH: 1,
      zoom: 1,
      minZoom: 1,
      offsetX: 0,
      offsetY: 0,
      dragging: false,
      startX: 0,
      startY: 0,
      startOffsetX: 0,
      startOffsetY: 0,
      stageSize: 300
    };

    function handleProfilePhotoUpload(event) {
      const file = event.target.files && event.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (e) => {
        openCropSheet(e.target.result);
      };
      reader.readAsDataURL(file);
    }

    function openCropSheet(dataUrl) {
      const img = new Image();
      img.onload = () => {
        const stageSize = Math.min(320, Math.max(240, (document.querySelector(".sheet")?.clientWidth || 360) - 36));
        const coverScale = Math.max(stageSize / img.naturalWidth, stageSize / img.naturalHeight);
        cropState = {
          src: dataUrl,
          naturalW: img.naturalWidth,
          naturalH: img.naturalHeight,
          zoom: 1,
          minZoom: 1,
          baseScale: coverScale,
          offsetX: 0,
          offsetY: 0,
          dragging: false,
          startX: 0,
          startY: 0,
          startOffsetX: 0,
          startOffsetY: 0,
          stageSize
        };

        const b = document.getElementById("sheetBody");
        b.innerHTML = `
          <h3 style="font-size:18px;font-weight:600;text-align:center;margin-bottom:14px">Ajustar foto de perfil</h3>
          <div class="crop-stage" id="cropStage" style="width:${stageSize}px;height:${stageSize}px">
            <img id="cropImg" src="${dataUrl}" alt="Pré-visualização" />
            <svg class="crop-overlay-svg" viewBox="0 0 100 100" preserveAspectRatio="none">
              <defs>
                <mask id="circleMask">
                  <rect width="100" height="100" fill="white" />
                  <circle cx="50" cy="50" r="44" fill="black" />
                </mask>
              </defs>
              <rect width="100" height="100" fill="rgba(20,20,24,0.48)" mask="url(#circleMask)" />
              <line x1="33.33" y1="0" x2="33.33" y2="100" stroke="rgba(255,255,255,0.45)" stroke-width="0.4" />
              <line x1="66.66" y1="0" x2="66.66" y2="100" stroke="rgba(255,255,255,0.45)" stroke-width="0.4" />
              <line x1="0" y1="33.33" x2="100" y2="33.33" stroke="rgba(255,255,255,0.45)" stroke-width="0.4" />
              <line x1="0" y1="66.66" x2="100" y2="66.66" stroke="rgba(255,255,255,0.45)" stroke-width="0.4" />
              <circle cx="50" cy="50" r="44" fill="none" stroke="rgba(255,255,255,0.9)" stroke-width="0.8" />
            </svg>
          </div>
          <div class="crop-zoom-row">
            <button type="button" class="crop-zoom-btn" onclick="stepCropZoom(-0.2)" aria-label="Diminuir zoom">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.35-4.35M8 11h6"/></svg>
            </button>
            <input id="cropZoomSlider" type="range" min="1" max="3" step="0.02" value="1" oninput="setCropZoom(this.value)">
            <button type="button" class="crop-zoom-btn" onclick="stepCropZoom(0.2)" aria-label="Aumentar zoom">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.35-4.35M11 8v6M8 11h6"/></svg>
            </button>
          </div>
          <div class="crop-actions">
            <button type="button" class="crop-btn-cancel" onclick="openSheet('profile')">Cancelar</button>
            <button type="button" class="crop-btn-save" onclick="saveCroppedProfilePhoto()">Salvar na moldura</button>
          </div>
        `;
        document.getElementById("backdrop").classList.add("open");
        bindCropGestures();
        updateCropTransform();
      };
      img.src = dataUrl;
    }

    function clampCropOffsets() {
      const scale = cropState.baseScale * cropState.zoom;
      const drawW = cropState.naturalW * scale;
      const drawH = cropState.naturalH * scale;
      const maxX = Math.max(0, (drawW - cropState.stageSize) / 2);
      const maxY = Math.max(0, (drawH - cropState.stageSize) / 2);
      cropState.offsetX = Math.max(-maxX, Math.min(maxX, cropState.offsetX));
      cropState.offsetY = Math.max(-maxY, Math.min(maxY, cropState.offsetY));
    }

    function updateCropTransform() {
      clampCropOffsets();
      const img = document.getElementById("cropImg");
      if (!img) return;
      const scale = cropState.baseScale * cropState.zoom;
      img.style.width = cropState.naturalW + "px";
      img.style.height = cropState.naturalH + "px";
      img.style.transform = `translate(-50%, -50%) translate(${cropState.offsetX}px, ${cropState.offsetY}px) scale(${scale})`;
    }

    function setCropZoom(val) {
      cropState.zoom = Math.max(1, Math.min(3, parseFloat(val) || 1));
      updateCropTransform();
    }

    function stepCropZoom(delta) {
      const next = Math.max(1, Math.min(3, cropState.zoom + delta));
      const slider = document.getElementById("cropZoomSlider");
      if (slider) slider.value = next.toFixed(2);
      setCropZoom(next);
    }

    function bindCropGestures() {
      const stage = document.getElementById("cropStage");
      if (!stage) return;
      stage.addEventListener("pointerdown", (e) => {
        e.stopPropagation();
        stage.setPointerCapture(e.pointerId);
        cropState.dragging = true;
        cropState.startX = e.clientX;
        cropState.startY = e.clientY;
        cropState.startOffsetX = cropState.offsetX;
        cropState.startOffsetY = cropState.offsetY;
      });
      stage.addEventListener("pointermove", (e) => {
        if (!cropState.dragging) return;
        cropState.offsetX = cropState.startOffsetX + (e.clientX - cropState.startX);
        cropState.offsetY = cropState.startOffsetY + (e.clientY - cropState.startY);
        updateCropTransform();
      });
      const endDrag = () => { cropState.dragging = false; };
      stage.addEventListener("pointerup", endDrag);
      stage.addEventListener("pointercancel", endDrag);
    }

    function saveCroppedProfilePhoto() {
      const outSize = 360;
      const canvas = document.createElement("canvas");
      canvas.width = outSize;
      canvas.height = outSize;
      const ctx = canvas.getContext("2d");
      const img = new Image();
      img.onload = () => {
        const ratio = outSize / cropState.stageSize;
        const scale = cropState.baseScale * cropState.zoom;
        const drawW = cropState.naturalW * scale * ratio;
        const drawH = cropState.naturalH * scale * ratio;
        const cx = outSize / 2 + cropState.offsetX * ratio;
        const cy = outSize / 2 + cropState.offsetY * ratio;
        ctx.clearRect(0, 0, outSize, outSize);
        ctx.drawImage(img, cx - drawW / 2, cy - drawH / 2, drawW, drawH);
        state.profilePhoto = canvas.toDataURL("image/jpeg", 0.9);
        saveState();
        renderProfileAvatar();
        closeSheet();
        showToast("Foto ajustada na moldura");
      };
      img.src = cropState.src;
    }

    function removeProfilePhoto() {
      state.profilePhoto = "";
      saveState();
      renderProfileAvatar();
      closeSheet();
      showToast("Foto de perfil removida");
    }

    function payInvoice() {
      if (state.invoice <= 0) return showToast("Fatura já zerada");
      const pay = Math.min(state.balance, state.invoice);
      state.balance -= pay;
      state.invoice -= pay;
      state.tx.unshift({ title: "Alívio de fatura", sub: "Cartão", amount: -pay, type: "out" });
      saveState();

    let statementMode = "use";
    let statementFilter = "all";
    function openStatementScreen() {
      const el = document.getElementById("statementScreen");
      if (!el) return;
      el.classList.add("open");
      el.setAttribute("aria-hidden", "false");
      renderStatementList();
    }
    function closeStatementScreen() {
      const el = document.getElementById("statementScreen");
      if (!el) return;
      el.classList.remove("open");
      el.setAttribute("aria-hidden", "true");
    }
    function switchStatementMode(mode) {
      statementMode = mode === "save" ? "save" : "use";
      document.getElementById("stmtTabUse")?.classList.toggle("active", statementMode === "use");
      document.getElementById("stmtTabSave")?.classList.toggle("active", statementMode === "save");
      const stmtBal = document.getElementById("stmtBalanceVal");
      if (stmtBal) stmtBal.textContent = statementMode === "save" ? fmt(state.investTotal) : fmt(state.balance);
    }
    function setStatementFilter(filter, btn) {
      statementFilter = filter;
      document.querySelectorAll(".statement-filter-chip").forEach(c => c.classList.toggle("active", c === btn));
      renderStatementList();
    }
    function toggleTxDirection(index, event) {
      if (event) event.stopPropagation();
      const item = state.tx[index];
      if (!item) return;
      item.type = item.type === "in" ? "out" : "in";
      item.amount = item.type === "in" ? Math.abs(item.amount) : -Math.abs(item.amount);
      saveState();
      renderStatementList();
      showToast(item.type === "in" ? "Marcado como recebido" : "Marcado como enviado");
    }
    function renderStatementList() {
      const container = document.getElementById("statementTxGroups");
      if (!container) return;
      const q = (document.getElementById("stmtSearchInput")?.value || "").trim().toLowerCase();
      const entries = state.tx
        .map((item, idx) => ({ item, idx }))
        .filter(({ item }) => {
          if (statementFilter !== "all" && item.type !== statementFilter) return false;
          if (!q) return true;
          return (item.title || "").toLowerCase().includes(q) || (item.sub || "").toLowerCase().includes(q);
        });
      if (!entries.length) {
        container.innerHTML = `<div style="padding:18px 0;color:#67666E;font-size:13.5px;text-align:center">Nenhuma transação encontrada.</div>`;
        return;
      }
      const grouped = new Map();
      entries.forEach(entry => {
        const label = entry.item.date || "Hoje";
        if (!grouped.has(label)) grouped.set(label, []);
        grouped.get(label).push(entry);
      });
      let outHtml = "";
      grouped.forEach((items, label) => {
        outHtml += `<div class="statement-date-label">${label}</div>`;
        outHtml += items.map(({ item, idx }) => {
          const isIn = item.type === "in";
          const valStr = state.privacy ? "••••••" : (isIn ? "+ " : "") + fmt(Math.abs(item.amount));
          return `<div class="tx-row">
            <div class="tx-left">
              <button type="button" class="tx-icon-box" onclick="handleTxIconMultiClick(${idx}, event)" aria-label="3 cliques alternam enviado/recebido; 6 cliques excluem">${isIn ? "&#8593;" : "&#8595;"}</button>
              <div style="min-width:0">
                <div class="tx-title" data-tx-edit="tx-title" data-idx="${idx}">${item.title}</div>
                <div class="tx-meta"><span data-tx-edit="tx-sub" data-idx="${idx}">${item.sub || "Pix"}</span></div>
              </div>
            </div>
            <div class="tx-right">
              <span class="tx-amount ${isIn ? "in" : ""}" data-tx-edit="tx-amount" data-idx="${idx}">${valStr}</span>
              <button type="button" class="tx-toggle-btn ${isIn ? "in" : ""}" onclick="toggleTxDirection(${idx}, event)">${isIn ? "Recebido" : "Enviado"}</button>
            </div>
          </div>`;
        }).join("");
      });
      container.innerHTML = outHtml;
    }
    function openNewTxSheet() {
      const b = document.getElementById("sheetBody");
      b.innerHTML = `<h3 style="font-size:17px;font-weight:600;margin-bottom:10px">Novo lançamento</h3>
        <input id="newTxTitle" placeholder="Nome" style="width:100%;padding:11px;border-radius:12px;border:1px solid #d4d4d8;margin-bottom:8px">
        <input id="newTxSub" value="Agora · Pix" style="width:100%;padding:11px;border-radius:12px;border:1px solid #d4d4d8;margin-bottom:8px">
        <input id="newTxDate" value="Hoje" style="width:100%;padding:11px;border-radius:12px;border:1px solid #d4d4d8;margin-bottom:8px">
        <input id="newTxAmount" type="number" step="0.01" placeholder="Valor R$" style="width:100%;padding:11px;border-radius:12px;border:1px solid #d4d4d8;margin-bottom:8px">
        <select id="newTxType" style="width:100%;padding:11px;border-radius:12px;border:1px solid #d4d4d8;margin-bottom:12px">
          <option value="out">Enviado</option><option value="in">Recebido</option>
        </select>
        <button onclick="addNewTx()" style="width:100%;padding:13px;border-radius:999px;border:none;background:#820AD1;color:#fff;font-weight:600">Adicionar</button>`;
      document.getElementById("backdrop").classList.add("open");
    }
    function addNewTx() {
      const title = (document.getElementById("newTxTitle").value || "").trim() || "Movimentação Pix";
      const sub = (document.getElementById("newTxSub").value || "").trim() || "Agora · Pix";
      const date = (document.getElementById("newTxDate").value || "").trim() || "Hoje";
      const amount = Math.abs(parseFloat(document.getElementById("newTxAmount").value) || 0);
      const type = document.getElementById("newTxType").value === "in" ? "in" : "out";
      if (!amount) return showToast("Informe um valor");
      state.tx.unshift({ title, sub, date, amount: type === "in" ? amount : -amount, type });
      saveState();
      renderStatementList();
      closeSheet();
      showToast("Lançamento adicionado");
    }

    const origRender = render;
    render = function() { origRender(); const sb = document.getElementById('stmtBalanceVal'); if (sb) sb.textContent = statementMode === 'save' ? fmt(state.investTotal) : fmt(state.balance); renderStatementList(); };
    render();
      showToast("Fatura aliviada (simulado)");
    }

    function openSheet(type) {
      const b = document.getElementById("sheetBody");
      if (type === "pix") {
        b.innerHTML = `<h3 style="font-size:17px;font-weight:600;margin-bottom:10px">Transferir via Pix (demo)</h3>
          <input id="pDest" placeholder="Nome ou chave" style="width:100%;padding:11px;border-radius:12px;border:1px solid #d4d4d8;margin-bottom:10px">
          <input id="pVal" type="number" step="0.01" placeholder="Valor R$" style="width:100%;padding:11px;border-radius:12px;border:1px solid #d4d4d8;margin-bottom:12px">
          <button onclick="sendPix()" style="width:100%;padding:13px;border-radius:999px;border:none;background:#820AD1;color:#fff;font-weight:600">Transferir</button>`;
      } else if (type === "pixCopiaCola") {
        b.innerHTML = `<h3 style="font-size:17px;font-weight:600;margin-bottom:10px">Pix Copia e Cola (demo)</h3>
          <textarea id="pCode" rows="3" placeholder="Cole o código Pix aqui" style="width:100%;padding:11px;border-radius:12px;border:1px solid #d4d4d8;margin-bottom:12px"></textarea>
          <button onclick="closeSheet();showToast('Código Pix validado (simulação)')" style="width:100%;padding:13px;border-radius:999px;border:none;background:#820AD1;color:#fff;font-weight:600">Continuar</button>`;
      } else if (type === "caixinhas") {
        b.innerHTML = `<h3 style="font-size:17px;font-weight:600;margin-bottom:10px">Caixinhas (4 rendendo)</h3>` +
          state.caixinhas.map(c => `<div style="display:flex;justify-content:space-between;padding:11px 0;border-bottom:1px solid #eee;font-size:14px"><span>${c.name}</span><strong>${fmt(c.amount)}</strong></div>`).join("");
      } else if (type === "statement") {
        b.innerHTML = `<h3 style="font-size:17px;font-weight:600;margin-bottom:10px">Extrato</h3>` +
          state.tx.map((t, i) => `<div style="display:flex;justify-content:space-between;padding:11px 0;border-bottom:1px solid #eee;font-size:14px"><div><strong data-tx-edit="tx-title" data-idx="${i}">${t.title}</strong><div style="font-size:12px;color:#666"><span data-tx-edit="tx-sub" data-idx="${i}">${t.sub}</span> · <span data-tx-edit="tx-date" data-idx="${i}">${t.date || "Hoje"}</span></div></div><strong style="color:${t.type==='in'?'#16794C':'#111'}" data-tx-edit="tx-amount" data-idx="${i}">${fmt(t.amount,true)}</strong></div>`).join("");
      } else if (type === "cards") {
        b.innerHTML = `<h3 style="font-size:17px;font-weight:600;margin-bottom:12px">Meus cartões (2)</h3>
          <div style="background:linear-gradient(135deg,#820AD1,#4B057B);color:#fff;padding:18px;border-radius:16px;margin-bottom:10px">
            <div style="font-size:12px;opacity:.8">Cartão virtual</div>
            <div style="font-size:18px;font-weight:600;letter-spacing:2px;margin:18px 0">•••• •••• •••• 4821</div>
            <div style="font-size:11px;opacity:.85">Fatura: ${fmt(state.invoice)}</div>
          </div>`;
      } else if (type === "profile") {
        const preview = state.profilePhoto
          ? `<img src="${state.profilePhoto}" alt="Foto de perfil" style="width:76px;height:76px;border-radius:50%;object-fit:cover;margin-bottom:10px;border:2px solid #820AD1">`
          : `<div style="width:76px;height:76px;border-radius:50%;background:#E7E6EB;color:#820AD1;display:flex;align-items:center;justify-content:center;font-size:26px;font-weight:700;margin:0 auto 10px">?</div>`;
        b.innerHTML = `<div style="text-align:center">
            <h3 style="font-size:17px;font-weight:600;margin-bottom:14px">Foto de perfil</h3>
            ${preview}
            <button onclick="triggerProfilePhotoPicker()" style="width:100%;padding:13px;border-radius:999px;border:none;background:#820AD1;color:#fff;font-weight:600;margin-bottom:8px">Escolher foto da galeria</button>
            ${state.profilePhoto ? `<button onclick="openCropSheet(state.profilePhoto)" style="width:100%;padding:12px;border-radius:999px;border:none;background:#ECEAEF;color:#18181C;font-weight:600;margin-bottom:8px">Ajustar na moldura</button><button onclick="removeProfilePhoto()" style="width:100%;padding:12px;border-radius:999px;border:none;background:#fee2e2;color:#991b1b;font-weight:600">Remover foto</button>` : ""}
          </div>`;
      } else {
        b.innerHTML = `<h3 style="font-size:17px;font-weight:600;margin-bottom:12px">Menu</h3>
          <button onclick="lock()" style="width:100%;padding:12px;border-radius:12px;border:none;background:#f0f1f5;font-weight:600;margin-bottom:8px">Bloquear (ver biometria)</button><button onclick="resetSavedData()" style="width:100%;padding:12px;border-radius:12px;border:none;background:#fee2e2;color:#991b1b;font-weight:600">Restaurar dados iniciais</button>`;
      }
      document.getElementById("backdrop").classList.add("open");
    }

    function sendPix() {
      const dest = document.getElementById("pDest").value.trim() || "Contato";
      const val = parseFloat(document.getElementById("pVal").value);
      if (!val || val <= 0 || val > state.balance) return showToast("Valor inválido ou sem saldo");
      state.balance -= val;
      state.tx.unshift({ title: "Pix enviado", sub: dest, amount: -val, type: "out" });
      saveState();

    let statementMode = "use";
    let statementFilter = "all";
    function openStatementScreen() {
      const el = document.getElementById("statementScreen");
      if (!el) return;
      el.classList.add("open");
      el.setAttribute("aria-hidden", "false");
      renderStatementList();
    }
    function closeStatementScreen() {
      const el = document.getElementById("statementScreen");
      if (!el) return;
      el.classList.remove("open");
      el.setAttribute("aria-hidden", "true");
    }
    function switchStatementMode(mode) {
      statementMode = mode === "save" ? "save" : "use";
      document.getElementById("stmtTabUse")?.classList.toggle("active", statementMode === "use");
      document.getElementById("stmtTabSave")?.classList.toggle("active", statementMode === "save");
      const stmtBal = document.getElementById("stmtBalanceVal");
      if (stmtBal) stmtBal.textContent = statementMode === "save" ? fmt(state.investTotal) : fmt(state.balance);
    }
    function setStatementFilter(filter, btn) {
      statementFilter = filter;
      document.querySelectorAll(".statement-filter-chip").forEach(c => c.classList.toggle("active", c === btn));
      renderStatementList();
    }
    function toggleTxDirection(index, event) {
      if (event) event.stopPropagation();
      const item = state.tx[index];
      if (!item) return;
      item.type = item.type === "in" ? "out" : "in";
      item.amount = item.type === "in" ? Math.abs(item.amount) : -Math.abs(item.amount);
      saveState();
      renderStatementList();
      showToast(item.type === "in" ? "Marcado como recebido" : "Marcado como enviado");
    }
    function renderStatementList() {
      const container = document.getElementById("statementTxGroups");
      if (!container) return;
      const q = (document.getElementById("stmtSearchInput")?.value || "").trim().toLowerCase();
      const entries = state.tx
        .map((item, idx) => ({ item, idx }))
        .filter(({ item }) => {
          if (statementFilter !== "all" && item.type !== statementFilter) return false;
          if (!q) return true;
          return (item.title || "").toLowerCase().includes(q) || (item.sub || "").toLowerCase().includes(q);
        });
      if (!entries.length) {
        container.innerHTML = `<div style="padding:18px 0;color:#67666E;font-size:13.5px;text-align:center">Nenhuma transação encontrada.</div>`;
        return;
      }
      const grouped = new Map();
      entries.forEach(entry => {
        const label = entry.item.date || "Hoje";
        if (!grouped.has(label)) grouped.set(label, []);
        grouped.get(label).push(entry);
      });
      let outHtml = "";
      grouped.forEach((items, label) => {
        outHtml += `<div class="statement-date-label">${label}</div>`;
        outHtml += items.map(({ item, idx }) => {
          const isIn = item.type === "in";
          const valStr = state.privacy ? "••••••" : (isIn ? "+ " : "") + fmt(Math.abs(item.amount));
          return `<div class="tx-row">
            <div class="tx-left">
              <button type="button" class="tx-icon-box" onclick="handleTxIconMultiClick(${idx}, event)" aria-label="3 cliques alternam enviado/recebido; 6 cliques excluem">${isIn ? "&#8593;" : "&#8595;"}</button>
              <div style="min-width:0">
                <div class="tx-title" data-tx-edit="tx-title" data-idx="${idx}">${item.title}</div>
                <div class="tx-meta"><span data-tx-edit="tx-sub" data-idx="${idx}">${item.sub || "Pix"}</span></div>
              </div>
            </div>
            <div class="tx-right">
              <span class="tx-amount ${isIn ? "in" : ""}" data-tx-edit="tx-amount" data-idx="${idx}">${valStr}</span>
              <button type="button" class="tx-toggle-btn ${isIn ? "in" : ""}" onclick="toggleTxDirection(${idx}, event)">${isIn ? "Recebido" : "Enviado"}</button>
            </div>
          </div>`;
        }).join("");
      });
      container.innerHTML = outHtml;
    }
    function openNewTxSheet() {
      const b = document.getElementById("sheetBody");
      b.innerHTML = `<h3 style="font-size:17px;font-weight:600;margin-bottom:10px">Novo lançamento</h3>
        <input id="newTxTitle" placeholder="Nome" style="width:100%;padding:11px;border-radius:12px;border:1px solid #d4d4d8;margin-bottom:8px">
        <input id="newTxSub" value="Agora · Pix" style="width:100%;padding:11px;border-radius:12px;border:1px solid #d4d4d8;margin-bottom:8px">
        <input id="newTxDate" value="Hoje" style="width:100%;padding:11px;border-radius:12px;border:1px solid #d4d4d8;margin-bottom:8px">
        <input id="newTxAmount" type="number" step="0.01" placeholder="Valor R$" style="width:100%;padding:11px;border-radius:12px;border:1px solid #d4d4d8;margin-bottom:8px">
        <select id="newTxType" style="width:100%;padding:11px;border-radius:12px;border:1px solid #d4d4d8;margin-bottom:12px">
          <option value="out">Enviado</option><option value="in">Recebido</option>
        </select>
        <button onclick="addNewTx()" style="width:100%;padding:13px;border-radius:999px;border:none;background:#820AD1;color:#fff;font-weight:600">Adicionar</button>`;
      document.getElementById("backdrop").classList.add("open");
    }
    function addNewTx() {
      const title = (document.getElementById("newTxTitle").value || "").trim() || "Movimentação Pix";
      const sub = (document.getElementById("newTxSub").value || "").trim() || "Agora · Pix";
      const date = (document.getElementById("newTxDate").value || "").trim() || "Hoje";
      const amount = Math.abs(parseFloat(document.getElementById("newTxAmount").value) || 0);
      const type = document.getElementById("newTxType").value === "in" ? "in" : "out";
      if (!amount) return showToast("Informe um valor");
      state.tx.unshift({ title, sub, date, amount: type === "in" ? amount : -amount, type });
      saveState();
      renderStatementList();
      closeSheet();
      showToast("Lançamento adicionado");
    }

    const origRender = render;
    render = function() { origRender(); const sb = document.getElementById('stmtBalanceVal'); if (sb) sb.textContent = statementMode === 'save' ? fmt(state.investTotal) : fmt(state.balance); renderStatementList(); };
    render();
      closeSheet();
      closePixScreen();
      showToast("Pix simulado enviado");
    }

    function closeSheet(e) {
      if (!e || e.target.id === "backdrop") {
        document.getElementById("backdrop").classList.remove("open");
      }
    }
    // ================= EDIÇÃO POR PRESSÃO LONGA (5s) — EXCETO BIOMETRIA =================
    const HOLD_DURATION_MS = 5000;
    let holdTimer = null;
    let holdRafId = null;
    let holdStartTime = 0;
    let holdTarget = null;
    let holdStartX = 0;
    let holdStartY = 0;
    let holdCompletedAt = 0;
    let holdPointerId = null;

    function isLockScreenActive() {
      const ls = document.getElementById("lockScreen");
      return ls && !ls.classList.contains("hidden") && ls.style.display !== "none";
    }

    function getEditableInfoTarget(el) {
      if (!el || el.nodeType !== 1 || isLockScreenActive()) return null;
      if (el.closest("#lockScreen")) return null;
      if (el.matches("input, textarea, select, button")) return null;

      const txEl = el.closest("[data-tx-edit]");
      if (txEl) return txEl;

      const keyEl = el.closest("[data-edit-key]");
      if (keyEl) return keyEl;

      const infoEl = el.closest(EDITABLE_TEXT_SELECTOR);
      if (infoEl) return infoEl;

      const leaf = el.closest("span, strong, p, h3, div");
      if (leaf && leaf.children.length === 0 && (leaf.textContent || "").trim().length > 0) {
        if (leaf.closest(".confirm-switch, .pin-keypad, .bottom-nav")) return null;
        return leaf;
      }
      return null;
    }

    function clearHoldVisual() {
      if (holdTarget) {
        holdTarget.classList.remove("longpress-holding");
        holdTarget.style.userSelect = "";
        holdTarget.style.webkitUserSelect = "";
        holdTarget.style.webkitTouchCallout = "";
      }
      const bar = document.getElementById("holdProgressBar");
      if (bar) {
        bar.classList.remove("active");
        bar.style.width = "0%";
      }
    }

    function cancelHold() {
      clearTimeout(holdTimer);
      holdTimer = null;
      if (holdRafId) {
        cancelAnimationFrame(holdRafId);
        holdRafId = null;
      }
      clearHoldVisual();
      holdTarget = null;
      holdPointerId = null;
    }

    function updateHoldProgress() {
      if (!holdTarget || !holdTimer) return;
      const elapsed = Date.now() - holdStartTime;
      const pct = Math.min(100, (elapsed / HOLD_DURATION_MS) * 100);
      const bar = document.getElementById("holdProgressBar");
      if (bar) {
        bar.classList.add("active");
        bar.style.width = pct.toFixed(1) + "%";
      }
      if (elapsed < HOLD_DURATION_MS) {
        holdRafId = requestAnimationFrame(updateHoldProgress);
      }
    }

    function openEditorForTarget(el) {
      const txKind = el.dataset.txEdit;
      const idx = Number(el.dataset.idx);

      if (txKind && !Number.isNaN(idx)) {
        if (txKind === "tx-title" && state.tx[idx]) {
          return openTextEditor(el, "Nome da transação", state.tx[idx].title, (v) => { state.tx[idx].title = v; saveState(); render(); openSheet("statement"); });
        }
        if (txKind === "tx-sub" && state.tx[idx]) {
          return openTextEditor(el, "Descrição da transação", state.tx[idx].sub, (v) => { state.tx[idx].sub = v; saveState(); render(); openSheet("statement"); });
        }
        if (txKind === "tx-date" && state.tx[idx]) {
          return openTextEditor(el, "Data da transação", state.tx[idx].date || "Hoje", (v) => { state.tx[idx].date = v; saveState(); render(); openSheet("statement"); });
        }
        if (txKind === "tx-amount" && state.tx[idx]) {
          return openCurrencyEditor("Valor da transação", Math.abs(state.tx[idx].amount), (v) => {
            const sign = state.tx[idx].amount < 0 ? -1 : 1;
            state.tx[idx].amount = sign * v;
            saveState(); render(); openSheet("statement");
          });
        }
        if (txKind === "caixinha-name" && state.caixinhas[idx]) {
          return openTextEditor(el, "Nome da caixinha", state.caixinhas[idx].name, (v) => { state.caixinhas[idx].name = v; saveState(); render(); });
        }
        if (txKind === "caixinha-amount" && state.caixinhas[idx]) {
          return openCurrencyEditor("Valor da caixinha", state.caixinhas[idx].amount, (v) => { state.caixinhas[idx].amount = v; saveState(); render(); });
        }
      }

      const key = el.dataset.editKey;
      const editType = el.dataset.editType;
      if (key && editType === "currency") {
        return openCurrencyEditor(el.dataset.editLabel || key, Number(state[key] ?? 0), (v) => { state[key] = v; saveState(); render(); });
      }
      if (key && editType === "limitTotal") {
        const currentAvail = Math.max(0, state.limitTotal - state.invoice);
        return openCurrencyEditor("Limite disponível do cartão", currentAvail, (v) => { state.limitTotal = state.invoice + v; saveState(); render(); });
      }

      const label = el.dataset.editLabel || "Informação";
      const currentText = (el.innerText || el.textContent || "").trim();
      openTextEditor(el, label, currentText, (v) => {
        const html = v.replace(/\n/g, "<br>");
        el.innerHTML = html;
        if (el.id) {
          customTexts["id:" + el.id] = html;
        } else {
          const scopeId = getScopeKey(el);
          const scope = scopeId === "root" ? document : (document.getElementById(scopeId) || document);
          const same = Array.from(scope.querySelectorAll("span, strong, p, h3, div")).filter(
            node => !node.closest("button") && node.children.length === 0 && (node.textContent || "").trim() === currentText
          );
          const idx = Math.max(0, same.indexOf(el));
          customTexts["entry:" + scopeId + ":" + idx + ":" + encodeURIComponent(currentText)] = html;
        }
        saveCustomTexts();
      });
    }

    function focusEditorField(id) {
      const el = document.getElementById(id);
      if (!el) return;
      try { el.focus({ preventScroll: false }); } catch (_) { el.focus(); }
      try { el.scrollIntoView({ block: "center", behavior: "instant" }); } catch (_) {}
      try {
        if (typeof el.setSelectionRange === "function") {
          el.setSelectionRange(0, el.value.length);
        }
      } catch (_) {}
    }

    function openCurrencyEditor(label, currentVal, onSave) {
      const b = document.getElementById("sheetBody");
      window.__onSaveEdit = onSave;
      const formatted = Number(currentVal).toFixed(2).replace(".", ",");
      b.innerHTML = `<h3 style="font-size:17px;font-weight:600;margin-bottom:4px">Editar ${label}</h3>
        <div style="font-size:12px;color:#666;margin-bottom:12px">Segure por 5s · Valor em R$</div>
        <input id="editNumInput" type="text" inputmode="decimal" enterkeyhint="done" autocomplete="off" value="${formatted}" style="width:100%;padding:12px;border-radius:12px;border:1.5px solid #820AD1;font-size:18px;margin-bottom:12px">
        <button onclick="applyCurrencyEdit()" style="width:100%;padding:13px;border-radius:999px;border:none;background:#820AD1;color:#fff;font-weight:600">Salvar alteração</button>`;
      const bd = document.getElementById("backdrop");
      bd.classList.add("open");
      focusEditorField("editNumInput");
      setTimeout(() => focusEditorField("editNumInput"), 50);
    }

    function applyCurrencyEdit() {
      const raw = String(document.getElementById("editNumInput").value || "").trim().replace(/\s+/g, "");
      const normalized = raw.includes(",")
        ? raw.replace(/\./g, "").replace(",", ".")
        : raw;
      const val = parseFloat(normalized);
      if (Number.isNaN(val) || val < 0) return showToast("Valor inválido");
      if (typeof window.__onSaveEdit === "function") window.__onSaveEdit(val);
      window.__onSaveEdit = null;
      closeSheet();
      showToast("Informação atualizada");
    }

    function openTextEditor(el, label, currentText, onSave) {
      const b = document.getElementById("sheetBody");
      window.__onSaveEdit = onSave;
      b.innerHTML = `<h3 style="font-size:17px;font-weight:600;margin-bottom:4px">Editar ${label}</h3>
        <div style="font-size:12px;color:#666;margin-bottom:12px">Segure por 5s</div>
        <textarea id="editTextInput" rows="3" enterkeyhint="done" style="width:100%;padding:12px;border-radius:12px;border:1.5px solid #820AD1;font-size:16px;margin-bottom:12px">${String(currentText).replace(/</g, "&lt;")}</textarea>
        <button onclick="applyTextEdit()" style="width:100%;padding:13px;border-radius:999px;border:none;background:#820AD1;color:#fff;font-weight:600">Salvar</button>`;
      const bd = document.getElementById("backdrop");
      bd.classList.add("open");
      focusEditorField("editTextInput");
      setTimeout(() => focusEditorField("editTextInput"), 50);
    }

    function applyTextEdit() {
      const val = document.getElementById("editTextInput").value;
      if (typeof window.__onSaveEdit === "function") window.__onSaveEdit(val);
      window.__onSaveEdit = null;
      closeSheet();
      showToast("Informação atualizada");
    }

    function startHold(target, clientX, clientY, pointerId) {
      cancelHold();
      if (isLockScreenActive()) return;
      if (document.getElementById("backdrop")?.classList.contains("open")) return;
      if (!target) return;

      holdTarget = target;
      holdPointerId = pointerId ?? null;
      holdStartX = clientX;
      holdStartY = clientY;
      holdStartTime = Date.now();

      target.classList.add("longpress-holding");
      target.style.userSelect = "none";
      target.style.webkitUserSelect = "none";
      target.style.webkitTouchCallout = "none";

      holdRafId = requestAnimationFrame(updateHoldProgress);
      holdTimer = setTimeout(() => {
        const el = holdTarget;
        cancelHold();
        if (!el || isLockScreenActive()) return;
        holdCompletedAt = Date.now();
        if (navigator.vibrate) navigator.vibrate([30, 30, 50]);
        openEditorForTarget(el);
      }, HOLD_DURATION_MS);
    }

    const shellEl = document.querySelector(".app-shell");

    shellEl.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      const target = getEditableInfoTarget(e.target);
      if (!target) return;
      startHold(target, e.clientX, e.clientY, e.pointerId);
    }, true);

    shellEl.addEventListener("pointermove", (e) => {
      if (!holdTarget || !holdTimer) return;
      if (holdPointerId !== null && e.pointerId !== holdPointerId) return;
      const dx = Math.abs(e.clientX - holdStartX);
      const dy = Math.abs(e.clientY - holdStartY);
      if (dx > 14 || dy > 14) cancelHold();
    }, { passive: true, capture: true });

    shellEl.addEventListener("pointerup", (e) => {
      if (holdPointerId !== null && e.pointerId !== holdPointerId) return;
      cancelHold();
    }, true);

    shellEl.addEventListener("pointercancel", cancelHold, true);
    window.addEventListener("blur", cancelHold);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) cancelHold();
    });
    document.getElementById("scrollArea")?.addEventListener("scroll", cancelHold, { passive: true });
    shellEl.addEventListener("scroll", cancelHold, { passive: true, capture: true });

    shellEl.addEventListener("contextmenu", (e) => {
      if (isLockScreenActive()) return;
      const target = getEditableInfoTarget(e.target);
      if (target || Date.now() - holdCompletedAt < 800) {
        e.preventDefault();
      }
    }, true);

    shellEl.addEventListener("click", (e) => {
      if (Date.now() - holdCompletedAt < 600) {
        e.preventDefault();
        e.stopPropagation();
      }
    }, true);


    let statementMode = "use";
    let statementFilter = "all";
    function openStatementScreen() {
      const el = document.getElementById("statementScreen");
      if (!el) return;
      el.classList.add("open");
      el.setAttribute("aria-hidden", "false");
      renderStatementList();
    }
    function closeStatementScreen() {
      const el = document.getElementById("statementScreen");
      if (!el) return;
      el.classList.remove("open");
      el.setAttribute("aria-hidden", "true");
    }
    function switchStatementMode(mode) {
      statementMode = mode === "save" ? "save" : "use";
      document.getElementById("stmtTabUse")?.classList.toggle("active", statementMode === "use");
      document.getElementById("stmtTabSave")?.classList.toggle("active", statementMode === "save");
      const stmtBal = document.getElementById("stmtBalanceVal");
      if (stmtBal) stmtBal.textContent = statementMode === "save" ? fmt(state.investTotal) : fmt(state.balance);
    }
    function setStatementFilter(filter, btn) {
      statementFilter = filter;
      document.querySelectorAll(".statement-filter-chip").forEach(c => c.classList.toggle("active", c === btn));
      renderStatementList();
    }
    function toggleTxDirection(index, event) {
      if (event) event.stopPropagation();
      const item = state.tx[index];
      if (!item) return;
      item.type = item.type === "in" ? "out" : "in";
      item.amount = item.type === "in" ? Math.abs(item.amount) : -Math.abs(item.amount);
      saveState();
      renderStatementList();
      showToast(item.type === "in" ? "Marcado como recebido" : "Marcado como enviado");
    }
    function renderStatementList() {
      const container = document.getElementById("statementTxGroups");
      if (!container) return;
      const q = (document.getElementById("stmtSearchInput")?.value || "").trim().toLowerCase();
      const entries = state.tx
        .map((item, idx) => ({ item, idx }))
        .filter(({ item }) => {
          if (statementFilter !== "all" && item.type !== statementFilter) return false;
          if (!q) return true;
          return (item.title || "").toLowerCase().includes(q) || (item.sub || "").toLowerCase().includes(q);
        });
      if (!entries.length) {
        container.innerHTML = `<div style="padding:18px 0;color:#67666E;font-size:13.5px;text-align:center">Nenhuma transação encontrada.</div>`;
        return;
      }
      const grouped = new Map();
      entries.forEach(entry => {
        const label = entry.item.date || "Hoje";
        if (!grouped.has(label)) grouped.set(label, []);
        grouped.get(label).push(entry);
      });
      let outHtml = "";
      grouped.forEach((items, label) => {
        outHtml += `<div class="statement-date-label">${label}</div>`;
        outHtml += items.map(({ item, idx }) => {
          const isIn = item.type === "in";
          const valStr = state.privacy ? "••••••" : (isIn ? "+ " : "") + fmt(Math.abs(item.amount));
          return `<div class="tx-row">
            <div class="tx-left">
              <button type="button" class="tx-icon-box" onclick="handleTxIconMultiClick(${idx}, event)" aria-label="3 cliques alternam enviado/recebido; 6 cliques excluem">${isIn ? "&#8593;" : "&#8595;"}</button>
              <div style="min-width:0">
                <div class="tx-title" data-tx-edit="tx-title" data-idx="${idx}">${item.title}</div>
                <div class="tx-meta"><span data-tx-edit="tx-sub" data-idx="${idx}">${item.sub || "Pix"}</span></div>
              </div>
            </div>
            <div class="tx-right">
              <span class="tx-amount ${isIn ? "in" : ""}" data-tx-edit="tx-amount" data-idx="${idx}">${valStr}</span>
              <button type="button" class="tx-toggle-btn ${isIn ? "in" : ""}" onclick="toggleTxDirection(${idx}, event)">${isIn ? "Recebido" : "Enviado"}</button>
            </div>
          </div>`;
        }).join("");
      });
      container.innerHTML = outHtml;
    }
    function openNewTxSheet() {
      const b = document.getElementById("sheetBody");
      b.innerHTML = `<h3 style="font-size:17px;font-weight:600;margin-bottom:10px">Novo lançamento</h3>
        <input id="newTxTitle" placeholder="Nome" style="width:100%;padding:11px;border-radius:12px;border:1px solid #d4d4d8;margin-bottom:8px">
        <input id="newTxSub" value="Agora · Pix" style="width:100%;padding:11px;border-radius:12px;border:1px solid #d4d4d8;margin-bottom:8px">
        <input id="newTxDate" value="Hoje" style="width:100%;padding:11px;border-radius:12px;border:1px solid #d4d4d8;margin-bottom:8px">
        <input id="newTxAmount" type="number" step="0.01" placeholder="Valor R$" style="width:100%;padding:11px;border-radius:12px;border:1px solid #d4d4d8;margin-bottom:8px">
        <select id="newTxType" style="width:100%;padding:11px;border-radius:12px;border:1px solid #d4d4d8;margin-bottom:12px">
          <option value="out">Enviado</option><option value="in">Recebido</option>
        </select>
        <button onclick="addNewTx()" style="width:100%;padding:13px;border-radius:999px;border:none;background:#820AD1;color:#fff;font-weight:600">Adicionar</button>`;
      document.getElementById("backdrop").classList.add("open");
    }
    function addNewTx() {
      const title = (document.getElementById("newTxTitle").value || "").trim() || "Movimentação Pix";
      const sub = (document.getElementById("newTxSub").value || "").trim() || "Agora · Pix";
      const date = (document.getElementById("newTxDate").value || "").trim() || "Hoje";
      const amount = Math.abs(parseFloat(document.getElementById("newTxAmount").value) || 0);
      const type = document.getElementById("newTxType").value === "in" ? "in" : "out";
      if (!amount) return showToast("Informe um valor");
      state.tx.unshift({ title, sub, date, amount: type === "in" ? amount : -amount, type });
      saveState();
      renderStatementList();
      closeSheet();
      showToast("Lançamento adicionado");
    }

    const origRender = render;
    render = function() { origRender(); const sb = document.getElementById('stmtBalanceVal'); if (sb) sb.textContent = statementMode === 'save' ? fmt(state.investTotal) : fmt(state.balance); renderStatementList(); };
    render();


    // ================= 3 CLIQUES (ALTERNAR) / 6 CLIQUES (EXCLUIR) NA SETA DO EXTRATO =================
    const txIconMultiClick = new Map();

    function applyToggleTxDirection(index) {
      const item = state.tx[index];
      if (!item) return;
      item.type = item.type === "in" ? "out" : "in";
      item.amount = item.type === "in" ? Math.abs(item.amount) : -Math.abs(item.amount);
      saveState();
      renderStatementList();
      showToast(item.type === "in" ? "Marcado como recebido" : "Marcado como enviado");
    }

    function deleteTxItem(index) {
      const item = state.tx[index];
      if (!item) return;
      state.tx.splice(index, 1);
      txIconMultiClick.clear();
      saveState();
      renderStatementList();
      showToast("Lançamento excluído");
    }

    function handleTxIconMultiClick(index, event) {
      if (event) event.stopPropagation();
      const now = Date.now();
      const current = txIconMultiClick.get(index) || { count: 0, timer: null, lastAt: 0 };

      if (current.timer) clearTimeout(current.timer);

      const count = now - current.lastAt <= 950 ? current.count + 1 : 1;

      if (count >= 6) {
        txIconMultiClick.delete(index);
        deleteTxItem(index);
        return;
      }

      const timer = setTimeout(() => {
        const entry = txIconMultiClick.get(index);
        txIconMultiClick.delete(index);
        if (entry && entry.count >= 3) {
          applyToggleTxDirection(index);
        }
      }, 650);

      txIconMultiClick.set(index, { count, timer, lastAt: now });
    }

// Registro do Service Worker (PWA / Offline)
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}
