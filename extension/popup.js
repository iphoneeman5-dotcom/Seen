const els = {
  noToken: document.getElementById("no-token"),
  loading: document.getElementById("loading"),
  form: document.getElementById("form"),
  previewImage: document.getElementById("preview-image"),
  title: document.getElementById("title"),
  price: document.getElementById("price"),
  size: document.getElementById("size"),
  store: document.getElementById("store"),
  save: document.getElementById("save"),
  status: document.getElementById("status"),
  openOptions: document.getElementById("open-options"),
  connect: document.getElementById("connect"),
  autoSaveToggle: document.getElementById("auto-save-toggle"),
  autoSaveHint: document.getElementById("auto-save-hint"),
};

function show(state) {
  [els.noToken, els.loading, els.form].forEach((el) => el.classList.add("hidden"));
  state.classList.remove("hidden");
}

els.openOptions.addEventListener("click", () => chrome.runtime.openOptionsPage());
els.connect.addEventListener("click", () => chrome.runtime.openOptionsPage());

let pageData = null;

function setAutoSaveHint(enabled) {
  els.autoSaveHint.textContent = enabled
    ? "On — Seen saves confident matches on its own"
    : "Off — Seen only saves when you tap Save";
}

async function loadAutoSaveState(apiUrl, token) {
  try {
    const res = await fetch(`${apiUrl}/api/extension/auto-save-settings`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return false;
    const { settings } = await res.json();
    return Boolean(settings?.enabled);
  } catch {
    return false;
  }
}

async function setAutoSaveState(apiUrl, token, enabled) {
  await fetch(`${apiUrl}/api/extension/auto-save-settings`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ enabled }),
  });
  // Invalidate the background worker's cache so the new rule state applies
  // to the very next candidate page, not just after the next alarm tick.
  await chrome.storage.local.remove("autoSaveSettingsFetchedAt");
}

async function init() {
  const { seenToken, seenApiUrl } = await chrome.storage.sync.get(["seenToken", "seenApiUrl"]);
  const apiUrl = seenApiUrl || "http://localhost:3000";

  if (!seenToken) {
    show(els.noToken);
    return;
  }

  show(els.loading);

  const autoSaveEnabled = await loadAutoSaveState(apiUrl, seenToken);
  els.autoSaveToggle.checked = autoSaveEnabled;
  setAutoSaveHint(autoSaveEnabled);
  els.autoSaveToggle.addEventListener("change", async () => {
    setAutoSaveHint(els.autoSaveToggle.checked);
    await setAutoSaveState(apiUrl, seenToken, els.autoSaveToggle.checked);
  });

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) return;

  try {
    pageData = await chrome.tabs.sendMessage(tab.id, { type: "SEEN_EXTRACT_PAGE_DATA" });
  } catch {
    // content script not injected (e.g. chrome:// page) — fall back to tab metadata
    pageData = {
      image: null,
      title: tab.title,
      price: null,
      size: null,
      url: tab.url,
      store: tab.url ? new URL(tab.url).hostname : null,
    };
  }

  els.previewImage.src = pageData.image || "";
  els.title.value = pageData.title || "";
  els.price.value = pageData.price ?? "";
  els.size.value = pageData.size || "";
  els.store.value = pageData.store || "";

  show(els.form);

  els.save.addEventListener("click", () => save(apiUrl, seenToken));
}

async function save(apiUrl, token) {
  els.save.disabled = true;
  els.status.textContent = "Saving…";

  try {
    const res = await fetch(`${apiUrl}/api/extension/save`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        imageUrl: pageData.image,
        title: els.title.value || null,
        price: els.price.value ? Number(els.price.value) : null,
        size: els.size.value || null,
        url: pageData.url,
        store: els.store.value || null,
        source: "chrome",
      }),
    });

    if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || "Save failed");

    els.status.textContent = "Saved to your closet ✓";
    setTimeout(() => window.close(), 900);
  } catch (err) {
    els.status.textContent = err.message || "Something went wrong.";
    els.save.disabled = false;
  }
}

init();
