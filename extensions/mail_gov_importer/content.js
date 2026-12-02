// Rajbhasha Dak Tracker - NIC Webmail (mail.gov.in) Direct Importer
(function () {
  if (window.__rajbhashaImporterInjected) return;
  window.__rajbhashaImporterInjected = true;

  function showToast(msg, isError = false) {
    let el = document.getElementById("rajbhasha-toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "rajbhasha-toast";
      el.style.cssText =
        "position:fixed;bottom:76px;right:20px;z-index:2147483647;padding:12px 16px;border-radius:10px;font-family:sans-serif;font-size:13px;font-weight:600;box-shadow:0 10px 25px rgba(0,0,0,0.25);max-width:360px;line-height:1.4;transition:opacity 0.3s;";
      document.body.appendChild(el);
    }
    el.style.background = isError ? "#991b1b" : "#0f172a";
    el.style.color = "#ffffff";
    el.style.border = isError ? "2px solid #fca5a5" : "2px solid #f59e0b";
    el.textContent = msg;
    el.style.opacity = "1";
    clearTimeout(window.__rajbhashaToastTimer);
    window.__rajbhashaToastTimer = setTimeout(() => {
      if (el) el.style.opacity = "0";
    }, 5500);
  }

  function findZimbraMessageId() {
    const urlStr = window.location.href;
    const idMatch = urlStr.match(/[?&#](?:id|msgId|mid|_uid)=(\d{2,})/i);
    if (idMatch) return idMatch[1];

    const selected = document.querySelector(
      ".RowSelected[id*='zli__'], .MsgHeaderTable[id], [id^='zv__TV__'][class*='Selected'], [id^='zv__CLV__'][class*='Selected'], tr.selected[id*='rcmrow']"
    );
    if (selected && selected.id) {
      const m = selected.id.match(/(\d{2,})/);
      if (m) return m[1];
    }

    try {
      if (window.appCtxt && window.appCtxt.getCurrentController) {
        const ctrl = window.appCtxt.getCurrentController();
        const msg = ctrl && ctrl.getMsg ? ctrl.getMsg() : null;
        if (msg && msg.id) return String(msg.id);
      }
    } catch (_) {}

    return null;
  }

  function extractOpenEmailFromDOM() {
    const docs = [document];
    document.querySelectorAll("iframe").forEach((fr) => {
      try {
        if (fr.contentDocument) docs.push(fr.contentDocument);
      } catch (_) {}
    });

    let subject = "";
    let sender = "";
    let bodyText = "";

    for (const d of docs) {
      if (!subject) {
        const subjEl = d.querySelector(
          ".SubjectCol, .MsgHeaderSubject, .subject, [class*='Subject'], h2.subject, h1"
        );
        if (subjEl && subjEl.innerText.trim()) subject = subjEl.innerText.trim();
      }
      if (!sender) {
        const fromEl = d.querySelector(
          ".MsgHeaderFrom, .addrBubble, .rcmContactAddress, [id*='_from'], [class*='From']"
        );
        if (fromEl && fromEl.innerText.trim()) sender = fromEl.innerText.trim();
      }
      const bodyEl = d.querySelector(
        ".MsgBody, .ZmMailMsgView, #messagebody, .message-part, [id*='__body'], [class*='msgBody']"
      );
      if (bodyEl && bodyEl.innerText.trim().length > bodyText.length) {
        bodyText = bodyEl.innerText.trim();
      }
    }

    if (!subject && document.title) {
      subject = document.title.replace(/ - (NIC|Zimbra|Webmail).*$/i, "").trim();
    }

    return { subject, sender, bodyText };
  }

  function sendToBackground(message) {
    return new Promise((resolve, reject) => {
      if (!chrome?.runtime?.sendMessage) {
        reject(new Error("एक्सटेंशन रीलोड करें (chrome://extensions)।"));
        return;
      }
      chrome.runtime.sendMessage(message, (resp) => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
          return;
        }
        if (!resp || !resp.ok) {
          reject(new Error((resp && resp.error) || "अज्ञात त्रुटि"));
          return;
        }
        resolve(resp.dak);
      });
    });
  }

  async function importCurrentEmail() {
    const btn = document.getElementById("rajbhasha-import-btn");
    if (btn) {
      btn.disabled = true;
      btn.innerText = "⏳ आयात हो रहा है...";
    }

    try {
      const msgId = findZimbraMessageId();
      if (msgId) {
        const candidateUrls = [
          `${window.location.origin}/service/home/~/?auth=co&id=${encodeURIComponent(msgId)}&fmt=eml`,
          `${window.location.origin}/?_task=mail&_action=viewsource&_uid=${encodeURIComponent(msgId)}&_extwin=1`
        ];
        for (const emlUrl of candidateUrls) {
          try {
            const emlResp = await fetch(emlUrl, { credentials: "include" });
            if (emlResp.ok) {
              const buf = await emlResp.arrayBuffer();
              if (buf.byteLength > 80) {
                const dak = await sendToBackground({
                  type: "IMPORT_EML_BYTES",
                  filename: `mail_gov_${msgId}.eml`,
                  bytes: Array.from(new Uint8Array(buf)),
                });
                showToast(`✓ डाक सं. ${dak.dak_unique_no} में .eml सफलतापूर्वक आयातित!`);
                return;
              }
            }
          } catch (_) {}
        }
      }

      const { subject, sender, bodyText } = extractOpenEmailFromDOM();
      if (!subject && !bodyText) {
        throw new Error("कृपया पहले mail.gov.in में कोई एक ईमेल खोलें (Open an email first)।");
      }

      const dak = await sendToBackground({
        type: "IMPORT_WEBMAIL_JSON",
        payload: {
          subject: subject || "mail.gov.in ईमेल",
          sender_name: sender || "NIC वेबमेल प्रेषक",
          sender_email: "",
          body: bodyText || "",
          source_url: window.location.href,
        },
      });
      showToast(`✓ डाक सं. ${dak.dak_unique_no} में ईमेल सफलतापूर्वक आयातित!`);
    } catch (err) {
      showToast(`त्रुटि: ${err.message}`, true);
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.innerText = "📥 डाक ट्रैकर में भेजें";
      }
    }
  }

  function injectFloatingButton() {
    if (window.top !== window.self) return;
    if (document.getElementById("rajbhasha-import-btn")) return;
    const btn = document.createElement("button");
    btn.id = "rajbhasha-import-btn";
    btn.type = "button";
    btn.innerText = "📥 डाक ट्रैकर में भेजें";
    btn.title = "खुले हुए ईमेल को सीधे राजभाषा डाक ट्रैकर (localhost:8000) में आयात करें";
    btn.style.cssText =
      "position:fixed;bottom:20px;right:20px;z-index:2147483646;background:#102a54;color:#ffffff;border:2px solid #f59e0b;border-radius:9999px;padding:10px 18px;font-family:sans-serif;font-size:13px;font-weight:700;cursor:pointer;box-shadow:0 8px 20px rgba(16,42,84,0.35);transition:transform 0.15s;";
    btn.onmouseenter = () => (btn.style.transform = "scale(1.04)");
    btn.onmouseleave = () => (btn.style.transform = "scale(1)");
    btn.onclick = importCurrentEmail;
    document.body.appendChild(btn);
  }

  injectFloatingButton();

  // Enable cross-window Drag & Drop from mail.gov.in Inbox rows directly into Rajbhasha Dak Tracker
  function enableInboxRowDragging() {
    const ROW_SEL = ".Row, tr.message, [id^='zli__'], [role='row'], tr";
    const markRows = () => {
      document.querySelectorAll(ROW_SEL).forEach((row) => {
        if (!row.getAttribute("data-rajbhasha-drag")) {
          row.setAttribute("data-rajbhasha-drag", "1");
          row.setAttribute("draggable", "true");
        }
      });
    };
    markRows();
    const obs = new MutationObserver(markRows);
    if (document.body) obs.observe(document.body, { childList: true, subtree: true });

    document.addEventListener(
      "dragstart",
      (e) => {
        const row = e.target?.closest?.(ROW_SEL);
        if (!row || !e.dataTransfer) return;

        const subjEl = row.querySelector(".SubjectCol, .subject, [id*='__su'], [class*='Subject']");
        const fromEl = row.querySelector(".FromCol, .from, .addrBubble, [id*='__fr'], [class*='From']");
        const rawText = (row.innerText || "").replace(/\s+/g, " ").trim();
        if (!rawText) return;

        const subject = (subjEl?.innerText || rawText.slice(0, 120) || "mail.gov.in ईमेल").trim();
        const sender = (fromEl?.innerText || "NIC वेबमेल प्रेषक").trim();
        const idMatch = (row.id || "").match(/(\d{2,})/);

        // Use standard text/plain so Chrome/Edge preserves it across https://mail.gov.in -> http://localhost:8000
        const structuredText = [
          "[RAJBHASHA-GOVMAIL]",
          `Subject: ${subject}`,
          `From: ${sender}`,
          `MsgId: ${idMatch ? idMatch[1] : ""}`,
          `URL: ${window.location.href}`,
          `Body: ${rawText}`,
        ].join("\n");

        try {
          e.dataTransfer.setData("text/plain", structuredText);
          e.dataTransfer.effectAllowed = "copy";
        } catch (_) {}
      },
      true
    );
  }

  enableInboxRowDragging();

  chrome.runtime?.onMessage?.addListener((msg, _sender, sendResponse) => {
    if (msg && msg.action === "IMPORT_CURRENT_EMAIL") {
      importCurrentEmail().then(() => sendResponse({ ok: true }));
      return true;
    }
  });
})();
