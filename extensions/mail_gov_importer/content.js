// Rajbhasha Dak Tracker - NIC Webmail (mail.gov.in) Direct Importer
(function () {
  if (window.__rajbhashaImporterInjected) return;
  window.__rajbhashaImporterInjected = true;

  const API_BASE = "http://localhost:8000";

  function showToast(msg, isError = false) {
    let el = document.getElementById("rajbhasha-toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "rajbhasha-toast";
      el.style.cssText =
        "position:fixed;bottom:76px;right:20px;z-index:2147483647;padding:12px 16px;border-radius:10px;font-family:sans-serif;font-size:13px;font-weight:600;box-shadow:0 10px 25px rgba(0,0,0,0.25);max-width:340px;line-height:1.4;transition:opacity 0.3s;";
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
    }, 5000);
  }

  function findZimbraMessageId() {
    // 1. Check URL query/hash for id= or msgId=
    const urlStr = window.location.href;
    const idMatch = urlStr.match(/[?&#](?:id|msgId|mid)=(\d{3,})/i);
    if (idMatch) return idMatch[1];

    // 2. Check selected row or open message container in Zimbra DOM
    const selected = document.querySelector(
      ".RowSelected[id*='zli__'], .MsgHeaderTable[id], [id^='zv__TV__'][class*='Selected'], [id^='zv__CLV__'][class*='Selected']"
    );
    if (selected && selected.id) {
      const m = selected.id.match(/(\d{3,})/);
      if (m) return m[1];
    }

    // 3. Check Zimbra appCtxt if accessible in page context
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
          ".SubjectCol, .MsgHeaderSubject, [class*='Subject'], h2, h1"
        );
        if (subjEl && subjEl.innerText.trim()) subject = subjEl.innerText.trim();
      }
      if (!sender) {
        const fromEl = d.querySelector(
          ".MsgHeaderFrom, .addrBubble, [id*='_from'], [class*='From']"
        );
        if (fromEl && fromEl.innerText.trim()) sender = fromEl.innerText.trim();
      }
      const bodyEl = d.querySelector(
        ".MsgBody, .ZmMailMsgView, [id*='__body'], [class*='msgBody']"
      );
      if (bodyEl && bodyEl.innerText.trim().length > bodyText.length) {
        bodyText = bodyEl.innerText.trim();
      }
    }

    if (!subject && document.title) {
      subject = document.title.replace(/ - NIC.*$/i, "").trim();
    }

    return { subject, sender, bodyText };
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
        // Fetch raw .eml directly using authenticated mail.gov.in session
        const emlUrl = `${window.location.origin}/service/home/~/?auth=co&id=${encodeURIComponent(
          msgId
        )}&fmt=eml`;
        const emlResp = await fetch(emlUrl, { credentials: "include" });
        if (emlResp.ok) {
          const blob = await emlResp.blob();
          if (blob.size > 50) {
            const fd = new FormData();
            fd.append("file", blob, `mail_gov_${msgId}.eml`);
            const apiResp = await fetch(`${API_BASE}/api/dak/import-eml`, {
              method: "POST",
              body: fd,
            });
            if (!apiResp.ok) {
              const errJson = await apiResp.json().catch(() => ({}));
              throw new Error(errJson.detail || `HTTP ${apiResp.status}`);
            }
            const dak = await apiResp.json();
            showToast(`✓ डाक सं. ${dak.dak_unique_no} में .eml सफलतापूर्वक आयातित!`);
            return;
          }
        }
      }

      // Fallback: Extract currently opened email from DOM
      const { subject, sender, bodyText } = extractOpenEmailFromDOM();
      if (!subject && !bodyText) {
        throw new Error("कृपया पहले mail.gov.in में कोई एक ईमेल खोलें (Open an email first)।");
      }

      const jsonResp = await fetch(`${API_BASE}/api/dak/import-webmail-json`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject: subject || "mail.gov.in ईमेल",
          sender_name: sender || "NIC वेबमेल प्रेषक",
          sender_email: "",
          body: bodyText || "",
          source_url: window.location.href,
        }),
      });
      if (!jsonResp.ok) {
        const errJson = await jsonResp.json().catch(() => ({}));
        throw new Error(errJson.detail || `HTTP ${jsonResp.status}`);
      }
      const dak = await jsonResp.json();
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

  chrome.runtime?.onMessage?.addListener((msg, _sender, sendResponse) => {
    if (msg && msg.action === "IMPORT_CURRENT_EMAIL") {
      importCurrentEmail().then(() => sendResponse({ ok: true }));
      return true;
    }
  });
})();
