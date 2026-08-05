// Service worker: sets up a right-click "Save image to Seen" context menu,
// and handles auto-capture messages from content scripts when the shopper
// has "Auto-save while shopping" turned on.

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "save-image-to-seen",
    title: "Save image to Seen",
    contexts: ["image"],
  });
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId !== "save-image-to-seen" || !info.srcUrl || !tab?.id) return;

  const { seenToken, seenApiUrl } = await chrome.storage.sync.get(["seenToken", "seenApiUrl"]);
  if (!seenToken) {
    chrome.action.openPopup();
    return;
  }

  const apiUrl = seenApiUrl || "http://localhost:3000";

  try {
    const res = await fetch(`${apiUrl}/api/extension/save`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${seenToken}` },
      body: JSON.stringify({
        imageUrl: info.srcUrl,
        url: tab.url,
        title: tab.title,
        store: tab.url ? new URL(tab.url).hostname.replace(/^www\./, "") : null,
        source: "chrome",
      }),
    });

    flashBadge(res.ok);
  } catch (err) {
    console.error("Seen: failed to save image", err);
    flashBadge(false);
  }
});

function flashBadge(ok) {
  chrome.action.setBadgeText({ text: ok ? "✓" : "!" });
  chrome.action.setBadgeBackgroundColor({ color: ok ? "#16a34a" : "#dc2626" });
  setTimeout(() => chrome.action.setBadgeText({ text: "" }), 2500);
}

const MAX_REMEMBERED_URLS = 500;

async function alreadyAutoSaved(url) {
  const { autoSavedUrls = [] } = await chrome.storage.local.get("autoSavedUrls");
  return autoSavedUrls.includes(url);
}

async function rememberAutoSaved(url) {
  const { autoSavedUrls = [] } = await chrome.storage.local.get("autoSavedUrls");
  const next = [...autoSavedUrls, url].slice(-MAX_REMEMBERED_URLS);
  await chrome.storage.local.set({ autoSavedUrls: next });
}

chrome.runtime.onMessage.addListener((message, sender) => {
  if (message?.type !== "SEEN_AUTO_CAPTURE") return;

  (async () => {
    const { seenToken, seenApiUrl, autoSaveEnabled } = await chrome.storage.sync.get([
      "seenToken",
      "seenApiUrl",
      "autoSaveEnabled",
    ]);
    if (!seenToken || !autoSaveEnabled) return;

    const data = message.data;
    if (!data?.url || !data?.image) return;
    if (await alreadyAutoSaved(data.url)) return;

    // Mark it remembered before the request resolves so a second content
    // script message for the same page (e.g. duplicate SPA route events)
    // can't race in and double-save it.
    await rememberAutoSaved(data.url);

    const apiUrl = seenApiUrl || "http://localhost:3000";

    try {
      const res = await fetch(`${apiUrl}/api/extension/save`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${seenToken}` },
        body: JSON.stringify({
          imageUrl: data.image,
          title: data.title,
          price: data.price,
          size: data.size,
          url: data.url,
          store: data.store,
          source: "chrome",
        }),
      });

      if (sender?.tab?.id) {
        chrome.action.setBadgeText({ tabId: sender.tab.id, text: res.ok ? "✓" : "!" });
        chrome.action.setBadgeBackgroundColor({ tabId: sender.tab.id, color: res.ok ? "#16a34a" : "#dc2626" });
        setTimeout(() => chrome.action.setBadgeText({ tabId: sender.tab.id, text: "" }), 2500);
      }
    } catch (err) {
      console.error("Seen: auto-capture failed", err);
    }
  })();

  return false;
});
