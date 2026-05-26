const storage = browser.storage.local;
const enabledPrefix = "enabled:";
const enabledInput = document.getElementById("enabled");

function getPageKey(url) {
  const pageUrl = new URL(url);
  return `${enabledPrefix}${pageUrl.origin}${pageUrl.pathname}${pageUrl.search}`;
}

async function loadState() {
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });

  if (!tab?.url) {
    enabledInput.checked = false;
    enabledInput.disabled = true;
    return;
  }

  const pageKey = getPageKey(tab.url);
  const result = await storage.get(pageKey);
  enabledInput.checked = Boolean(result[pageKey]);
  enabledInput.disabled = false;
}

async function setState(enabled) {
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });

  if (!tab?.url) {
    return;
  }

  const pageKey = getPageKey(tab.url);
  await storage.set({
    [pageKey]: enabled,
  });
}

enabledInput.addEventListener("change", () => {
  setState(enabledInput.checked);
});

loadState().catch(() => {
  enabledInput.checked = false;
  enabledInput.disabled = true;
});

document.getElementById("openPdfViewer").addEventListener("click", async () => {
  const url = browser.runtime.getURL("pdfjs/web/viewer.html");
  await browser.tabs.create({ url });
});
