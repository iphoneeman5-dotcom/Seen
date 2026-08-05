// Service worker: sets up a right-click "Save image to Seen" context menu
// as a faster path than opening the popup.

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

    chrome.action.setBadgeText({ text: res.ok ? "✓" : "!" });
    chrome.action.setBadgeBackgroundColor({ color: res.ok ? "#16a34a" : "#dc2626" });
    setTimeout(() => chrome.action.setBadgeText({ text: "" }), 2500);
  } catch (err) {
    console.error("Seen: failed to save image", err);
    chrome.action.setBadgeText({ text: "!" });
    setTimeout(() => chrome.action.setBadgeText({ text: "" }), 2500);
  }
});
