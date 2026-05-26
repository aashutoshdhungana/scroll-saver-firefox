const storage = browser.storage.local;
const SAVE_DEBOUNCE_MS = 200;
const RESTORE_RETRY_MS = 200;
const MAX_RESTORE_RETRIES = 20;
const scrollKey = `scroll:${location.origin}${location.pathname}${location.search}`;
const enabledKey = `enabled:${location.origin}${location.pathname}${location.search}`;

let saveTimer = null;
let restoreAttempts = 0;
let restored = false;
let listenersAttached = false;
let enabled = false;

function getMaxScrollY() {
  return Math.max(
    document.documentElement.scrollHeight - window.innerHeight,
    0,
  );
}

function scheduleSave() {
  if (saveTimer !== null) {
    clearTimeout(saveTimer);
  }

  saveTimer = setTimeout(() => {
    saveTimer = null;
    saveScrollPosition();
  }, SAVE_DEBOUNCE_MS);
}

async function saveScrollPosition() {
  if (!enabled) {
    return;
  }

  try {
    await storage.set({
      [scrollKey]: {
        x: Math.max(0, Math.round(window.scrollX)),
        y: Math.max(0, Math.round(window.scrollY)),
        savedAt: Date.now(),
      },
    });
  } catch {
    return;
  }
}

async function restoreScrollPosition() {
  if (restored || !enabled) {
    return;
  }

  try {
    const result = await storage.get(scrollKey);
    const saved = result[scrollKey];

    if (!saved) {
      restored = true;
      return;
    }

    const targetX = Math.max(0, Math.round(saved.x || 0));
    const targetY = Math.max(0, Math.round(saved.y || 0));
    const maxScrollY = getMaxScrollY();

    if (maxScrollY < targetY && restoreAttempts < MAX_RESTORE_RETRIES) {
      restoreAttempts += 1;
      setTimeout(restoreScrollPosition, RESTORE_RETRY_MS);
      return;
    }

    restored = true;
    window.scrollTo(targetX, Math.min(targetY, maxScrollY));
    scheduleSave();
  } catch {
    restored = true;
  }
}

function queueRestore() {
  if (!enabled || restored) {
    return;
  }

  const restore = () => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        restoreScrollPosition();
      });
    });
  };

  if (document.readyState === "complete") {
    restore();
    return;
  }

  window.addEventListener("load", restore, { once: true });
}

function attachListeners() {
  if (listenersAttached) {
    return;
  }

  listenersAttached = true;

  if (typeof history.scrollRestoration === "string") {
    history.scrollRestoration = "manual";
  }

  window.addEventListener("scroll", scheduleSave, { passive: true });
  window.addEventListener("pagehide", saveScrollPosition);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") {
      saveScrollPosition();
    }
  });
}

async function syncEnabledState() {
  try {
    const result = await storage.get(enabledKey);
    enabled = Boolean(result[enabledKey]);

    if (!enabled) {
      return;
    }

    attachListeners();
    queueRestore();
  } catch {
    enabled = false;
  }
}

browser.storage.onChanged.addListener((changes, areaName) => {
  if (areaName !== "local" || !changes[enabledKey]) {
    return;
  }

  enabled = Boolean(changes[enabledKey].newValue);

  if (enabled) {
    attachListeners();
    queueRestore();
  }
});

syncEnabledState();
