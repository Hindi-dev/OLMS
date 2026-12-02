document.getElementById("sendBtn").addEventListener("click", async () => {
  const statusEl = document.getElementById("status");
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab || !tab.id) {
    statusEl.textContent = "कोई सक्रिय टैब नहीं मिला।";
    return;
  }
  chrome.tabs.sendMessage(tab.id, { action: "IMPORT_CURRENT_EMAIL" }, () => {
    if (chrome.runtime.lastError) {
      statusEl.textContent = "कृपया पहले mail.gov.in खोलें या पेज रीलोड करें।";
    } else {
      statusEl.textContent = "आयात अनुरोध भेजा गया!";
    }
  });
});
