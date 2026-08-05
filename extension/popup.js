const els = {
  noToken: document.getElementById("no-token"),
  loading: document.getElementById("loading"),
  form: document.getElementById("form"),
  previewImage: document.getElementById("preview-image"),
  title: document.getElementById("title"),
  price: document.getElementById("price"),
  store: document.getElementById("store"),
  save: document.getElementById("save"),
  status: document.getElementById("status"),
  openOptions: document.getElementById("open-options"),
};

function show(state) {
  [els.noToken, els.loading, els.form].forEach((el) => el.classList.add("hidden"));
  state.classList.remove("hidden");
}

els.openOptions.addEventListener("click", () => chrome.runtime.openOptionsPage());

let pageData = null;

async function init() {
  const { seenToken, seenApiUrl } = await chrome.storage.sync.get(["seenToken", "seenApiUrl"]);

  if (!seenToken) {
    show(els.noToken);
    return;
  }

  show(els.loading);

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) return;

  try {
    pageData = await chrome.tabs.sendMessage(tab.id, { type: "SEEN_EXTRACT_PAGE_DATA" });
  } catch {
    // content script not injected (e.g. chrome:// page) — fall back to tab metadata
    pageData = { image: null, title: tab.title, price: null, url: tab.url, store: tab.url ? new URL(tab.url).hostname : null };
  }

  els.previewImage.src = pageData.image || "";
  els.title.value = pageData.title || "";
  els.price.value = pageData.price ?? "";
  els.store.value = pageData.store || "";

  show(els.form);

  els.save.addEventListener("click", () => save(seenApiUrl || "http://localhost:3000", seenToken));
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
