const storage = browser.storage.local;
const settingsKey = "settings";
const enabledInput = document.getElementById("enabled");

async function loadState() {
  const result = await storage.get(settingsKey);
  enabledInput.checked = Boolean(result[settingsKey]?.enabled);
}

async function setState(enabled) {
  await storage.set({
    [settingsKey]: {
      enabled,
    },
  });
}

enabledInput.addEventListener("change", () => {
  setState(enabledInput.checked);
});

loadState().catch(() => {
  enabledInput.checked = false;
});
