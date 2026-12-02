// MV3 Service Worker: relays .eml & webmail payloads from mail.gov.in to local Rajbhasha Dak Tracker
const API_CANDIDATES = ["http://127.0.0.1:8000", "http://localhost:8000"];

async function postToLocalApp(path, options) {
  let lastErr = null;
  for (const base of API_CANDIDATES) {
    try {
      const resp = await fetch(`${base}${path}`, options);
      if (!resp.ok) {
        const errJson = await resp.json().catch(() => ({}));
        throw new Error(errJson.detail || `HTTP ${resp.status}`);
      }
      return await resp.json();
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr || new Error("राजभाषा-प्रबंधक सर्वर (localhost:8000) से संपर्क नहीं हो सका।");
}

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (!msg || !msg.type) return false;

  if (msg.type === "IMPORT_EML_BYTES") {
    (async () => {
      try {
        const bytes = new Uint8Array(msg.bytes || []);
        const blob = new Blob([bytes], { type: "message/rfc822" });
        const fd = new FormData();
        fd.append("file", blob, msg.filename || "mail_gov_email.eml");
        const dak = await postToLocalApp("/api/dak/import-eml", {
          method: "POST",
          body: fd,
        });
        sendResponse({ ok: true, dak });
      } catch (err) {
        sendResponse({ ok: false, error: err.message || String(err) });
      }
    })();
    return true;
  }

  if (msg.type === "IMPORT_WEBMAIL_JSON") {
    (async () => {
      try {
        const dak = await postToLocalApp("/api/dak/import-webmail-json", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(msg.payload || {}),
        });
        sendResponse({ ok: true, dak });
      } catch (err) {
        sendResponse({ ok: false, error: err.message || String(err) });
      }
    })();
    return true;
  }

  return false;
});
