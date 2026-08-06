// Service worker: sets up a right-click "Save image to Seen" context menu,
// caches the user's real Smart Auto Save rules from the Seen API, and
// evaluates every dwell-qualified product page against those rules before
// ever saving anything on the shopper's behalf.

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "save-image-to-seen",
    title: "Save image to Seen",
    contexts: ["image"],
  });
  chrome.alarms.create("seen-refresh-settings", { periodInMinutes: 15 });
  refreshAutoSaveSettings();
});

chrome.runtime.onStartup?.addListener(() => refreshAutoSaveSettings());

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === "seen-refresh-settings") refreshAutoSaveSettings();
});

async function apiBase() {
  const { seenApiUrl } = await chrome.storage.sync.get(["seenApiUrl"]);
  return seenApiUrl || "http://localhost:3000";
}

/**
 * Pulls the user's live auto_save_settings row (+ which size-profile
 * categories they've filled in) and caches it locally. The whole point is
 * that this table — not a local boolean — is the single source of truth
 * for whether/what Seen is allowed to save on its own.
 */
async function refreshAutoSaveSettings() {
  const { seenToken } = await chrome.storage.sync.get(["seenToken"]);
  if (!seenToken) return;

  try {
    const res = await fetch(`${(await apiBase())}/api/extension/auto-save-settings`, {
      headers: { Authorization: `Bearer ${seenToken}` },
    });
    if (!res.ok) return;
    const { settings, sizedCategories } = await res.json();
    await chrome.storage.local.set({
      autoSaveSettings: settings,
      sizedCategories,
      autoSaveSettingsFetchedAt: Date.now(),
    });
  } catch (err) {
    console.error("Seen: failed to refresh auto-save settings", err);
  }
}

async function getCachedSettings() {
  const { autoSaveSettings, sizedCategories, autoSaveSettingsFetchedAt } = await chrome.storage.local.get([
    "autoSaveSettings",
    "sizedCategories",
    "autoSaveSettingsFetchedAt",
  ]);

  // Cache older than 10 minutes (or missing) — refresh before deciding,
  // so a rule change in the app takes effect quickly rather than waiting
  // for the next 15-minute alarm.
  if (!autoSaveSettingsFetchedAt || Date.now() - autoSaveSettingsFetchedAt > 10 * 60 * 1000) {
    await refreshAutoSaveSettings();
    const refreshed = await chrome.storage.local.get(["autoSaveSettings", "sizedCategories"]);
    return refreshed;
  }

  return { autoSaveSettings, sizedCategories };
}

/**
 * The actual rule engine. Every gate here maps directly to a real column
 * on auto_save_settings — nothing here is decorative. Returns
 * { passes, reason } so callers/logs can explain a skip.
 */
function evaluateAutoSaveRules(data, settings, sizedCategories) {
  if (!settings?.enabled) return { passes: false, reason: "Auto Save is off" };

  if (settings.paused_until && new Date(settings.paused_until) > new Date()) {
    return { passes: false, reason: "Auto Save is paused" };
  }

  if (settings.site_denylist?.some((site) => data.store?.includes(site))) {
    return { passes: false, reason: "Site is on the denylist" };
  }

  if (settings.never_save_sold_out && data.soldOut) {
    return { passes: false, reason: "Item is sold out" };
  }

  if (settings.category_allowlist?.length) {
    if (!data.category || !settings.category_allowlist.includes(data.category)) {
      return { passes: false, reason: "Category not in allowlist" };
    }
  }

  if (settings.brand_allowlist?.length) {
    const brandMatch = data.brand && settings.brand_allowlist.some((b) => b.toLowerCase() === data.brand.toLowerCase());
    if (!brandMatch) return { passes: false, reason: "Brand not in allowlist" };
  }

  if (settings.budget_max != null && data.price != null && data.price > settings.budget_max) {
    return { passes: false, reason: "Over budget" };
  }

  if (settings.only_if_size_exists) {
    const relevantSizeCategories = ITEM_CATEGORY_TO_SIZE_CATEGORIES[data.category];
    // Categories with no meaningful size-profile equivalent (bags, other,
    // etc.) can't be gated on "do you have a size for this" — nothing to
    // check, so this rule doesn't apply to them rather than blocking
    // everything in categories the size profile was never meant to cover.
    if (relevantSizeCategories) {
      const hasSize = relevantSizeCategories.some((c) => sizedCategories?.includes(c));
      if (!hasSize) return { passes: false, reason: "No size profile set for this category" };
    }
  }

  return { passes: true, reason: null };
}

// Bridges the coarser AI/items category taxonomy (what `category_allowlist`
// is expressed in, and what content.js's client-side guess produces) to
// the finer size_profiles category taxonomy, for the "only if sized" rule.
const ITEM_CATEGORY_TO_SIZE_CATEGORIES = {
  shoes: ["shoes"],
  outerwear: ["jackets"],
  bottoms: ["pants", "jeans", "shorts"],
  tops: ["tops", "shirts"],
  accessories: ["belts", "rings", "hats", "accessories"],
  // dresses, bags, activewear, swimwear, other: no size-profile equivalent.
};

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId !== "save-image-to-seen" || !info.srcUrl || !tab?.id) return;

  const { seenToken } = await chrome.storage.sync.get(["seenToken"]);
  if (!seenToken) {
    chrome.action.openPopup();
    return;
  }

  try {
    const res = await saveToSeen(seenToken, {
      imageUrl: info.srcUrl,
      url: tab.url,
      title: tab.title,
      store: tab.url ? new URL(tab.url).hostname.replace(/^www\./, "") : null,
      source: "chrome",
    });
    flashBadge(res.ok);
  } catch (err) {
    console.error("Seen: failed to save image", err);
    flashBadge(false);
  }
});

function flashBadge(ok, tabId) {
  const target = tabId ? { tabId } : {};
  chrome.action.setBadgeText({ ...target, text: ok ? "✓" : "!" });
  chrome.action.setBadgeBackgroundColor({ ...target, color: ok ? "#16a34a" : "#dc2626" });
  setTimeout(() => chrome.action.setBadgeText({ ...target, text: "" }), 2500);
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

async function saveToSeen(token, payload) {
  const res = await fetch(`${await apiBase()}/api/extension/save`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(payload),
  });
  return res;
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  // Explicit, one-click save from the floating "Save to Seen" button —
  // always allowed as long as the extension is connected, independent of
  // any Auto Save rule (those only gate saves nobody clicked for).
  if (message?.type === "SEEN_MANUAL_CAPTURE") {
    (async () => {
      const { seenToken } = await chrome.storage.sync.get(["seenToken"]);
      if (!seenToken) {
        sendResponse({ ok: false, reason: "Not connected" });
        return;
      }
      const data = message.data;
      if (!data?.url || !data?.image) {
        sendResponse({ ok: false, reason: "Nothing to save" });
        return;
      }
      try {
        const res = await saveToSeen(seenToken, {
          imageUrl: data.image,
          title: data.title,
          price: data.price,
          size: data.size,
          url: data.url,
          store: data.store,
          source: "chrome",
        });
        let duplicate = false;
        if (res.ok) {
          await rememberAutoSaved(data.url);
          try {
            const body = await res.clone().json();
            duplicate = !!body?.duplicate;
          } catch {
            // Non-JSON or empty body — treat as a normal (non-duplicate) save.
          }
        }
        if (sender?.tab?.id) flashBadge(res.ok, sender.tab.id);
        sendResponse({ ok: res.ok, duplicate, reason: res.ok ? null : "Save failed" });
      } catch (err) {
        console.error("Seen: manual capture failed", err);
        sendResponse({ ok: false, reason: "Network error" });
      }
    })();
    return true; // keep the message channel open for the async response
  }

  // A page that's been dwelled on long enough to be a real auto-save
  // candidate — still has to clear every configured rule before it saves.
  if (message?.type === "SEEN_AUTO_CAPTURE_CANDIDATE") {
    (async () => {
      const { seenToken } = await chrome.storage.sync.get(["seenToken"]);
      if (!seenToken) return;

      const data = message.data;
      if (!data?.url || !data?.image) return;
      if (await alreadyAutoSaved(data.url)) return;

      const { autoSaveSettings, sizedCategories } = await getCachedSettings();
      const { passes, reason } = evaluateAutoSaveRules(data, autoSaveSettings, sizedCategories);
      if (!passes) {
        console.debug(`Seen: skipped auto-save (${reason})`, data.url);
        return;
      }

      // Mark it remembered before the request resolves so a second
      // message for the same page (e.g. duplicate SPA route events) can't
      // race in and double-save it.
      await rememberAutoSaved(data.url);

      try {
        const res = await saveToSeen(seenToken, {
          imageUrl: data.image,
          title: data.title,
          price: data.price,
          size: data.size,
          url: data.url,
          store: data.store,
          source: "chrome",
        });
        if (sender?.tab?.id) flashBadge(res.ok, sender.tab.id);
      } catch (err) {
        console.error("Seen: auto-capture failed", err);
      }
    })();
    return false;
  }

  return false;
});
