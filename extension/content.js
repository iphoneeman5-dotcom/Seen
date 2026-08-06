// Runs on every page. Extracts the most likely product image, title,
// price, size, brand, and stock status so the popup can prefill a save
// without the user typing anything — and, when Smart Auto Save is on, so
// the background worker can weigh a full rule set before saving on its own.

function meta(name) {
  const el =
    document.querySelector(`meta[property="${name}"]`) ||
    document.querySelector(`meta[name="${name}"]`);
  return el?.getAttribute("content")?.trim() || null;
}

function findJsonLdProduct() {
  const scripts = document.querySelectorAll('script[type="application/ld+json"]');
  for (const script of scripts) {
    try {
      const data = JSON.parse(script.textContent || "{}");
      const items = Array.isArray(data) ? data : [data];
      for (const item of items) {
        const graph = item["@graph"] ? item["@graph"] : [item];
        for (const node of graph) {
          if (node["@type"] === "Product" || (Array.isArray(node["@type"]) && node["@type"].includes("Product"))) {
            return node;
          }
        }
      }
    } catch {
      // ignore malformed JSON-LD
    }
  }
  return null;
}

function findPriceFallback() {
  const priceSelectors = [
    "[itemprop='price']",
    "[data-price]",
    ".price",
    ".product-price",
    "[class*='Price']",
  ];
  for (const selector of priceSelectors) {
    const el = document.querySelector(selector);
    const text = el?.getAttribute("content") || el?.textContent;
    if (text) {
      const match = text.replace(/,/g, "").match(/(\d+(\.\d{1,2})?)/);
      if (match) return parseFloat(match[1]);
    }
  }
  return null;
}

function largestVisibleImage() {
  const images = Array.from(document.querySelectorAll("img"));
  let best = null;
  let bestArea = 0;
  for (const img of images) {
    const rect = img.getBoundingClientRect();
    const area = rect.width * rect.height;
    if (area > bestArea && img.src && !img.src.startsWith("data:")) {
      bestArea = area;
      best = img.src;
    }
  }
  return best;
}

// Looks for a size the shopper has actively selected on the page: a
// schema.org Product size, a checked/pressed/"selected" size swatch, or a
// dropdown/select whose name/id mentions "size" with a chosen value.
function findSelectedSize(product) {
  const productSize =
    product?.size ||
    (Array.isArray(product?.additionalProperty)
      ? product.additionalProperty.find((p) => /size/i.test(p?.name ?? ""))?.value
      : null);
  if (productSize) return String(productSize).trim();

  const sizeContainerSelectors = [
    "[class*='size' i]",
    "[data-testid*='size' i]",
    "[aria-label*='size' i]",
  ];
  for (const containerSelector of sizeContainerSelectors) {
    const containers = document.querySelectorAll(containerSelector);
    for (const container of containers) {
      const selected = container.querySelector(
        "[aria-checked='true'], [aria-selected='true'], [aria-pressed='true'], .selected, .active, input:checked"
      );
      if (selected) {
        const text = (selected.getAttribute("aria-label") || selected.value || selected.textContent || "").trim();
        if (text && text.length <= 12) return text;
      }
    }
  }

  const sizeSelect = document.querySelector("select[name*='size' i], select[id*='size' i]");
  if (sizeSelect && sizeSelect.value) {
    const option = sizeSelect.options[sizeSelect.selectedIndex];
    const text = (option?.textContent || sizeSelect.value).trim();
    if (text && !/select|choose/i.test(text)) return text;
  }

  return null;
}

function findBrand(product) {
  const brand = product?.brand;
  if (typeof brand === "string") return brand.trim();
  if (brand?.name) return String(brand.name).trim();
  return meta("product:brand") || meta("og:site_name") || null;
}

// Best-effort only — used purely as a positive signal for Smart Auto
// Save's category allowlist, never as fact shown to the user. Real
// category classification happens server-side via AI vision after save.
// Deliberately the SAME taxonomy as the AI pipeline's `items.category`
// enum (src/lib/ai/analyze.ts) and the Settings category-allowlist picker
// — not the finer size-profile category set, which is a different list
// used for a different purpose (see background.js's size-profile mapping
// for how the two are reconciled for the "only if sized" rule).
const CATEGORY_KEYWORDS = {
  shoes: ["shoe", "sneaker", "boot", "sandal", "heel", "loafer"],
  outerwear: ["jacket", "coat", "parka", "blazer"],
  bottoms: ["jean", "denim", "pant", "trouser", "chino", "short", "skirt"],
  dresses: ["dress", "gown"],
  tops: ["shirt", "blouse", "top", "tee", "t-shirt", "sweater", "hoodie", "sweatshirt", "knit"],
  bags: ["bag", "backpack", "tote", "purse"],
  activewear: ["legging", "activewear", "athletic", "running short", "sports bra"],
  swimwear: ["swim", "bikini", "swimsuit", "trunks"],
  accessories: ["belt", "ring", "hat", "cap", "beanie", "scarf", "glove", "wallet", "sunglasses", "jewelry", "accessory"],
};

function guessCategory(title, jsonLdCategory) {
  const haystack = `${jsonLdCategory || ""} ${title || ""}`.toLowerCase();
  for (const [category, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    if (keywords.some((k) => haystack.includes(k))) return category;
  }
  return null;
}

function findSoldOut(product) {
  const availability = product?.offers?.availability || product?.offers?.[0]?.availability || "";
  if (/OutOfStock|SoldOut/i.test(String(availability))) return true;

  const bodyText = document.body?.innerText?.slice(0, 20000) || "";
  return /\b(sold out|out of stock|currently unavailable|no longer available)\b/i.test(bodyText);
}

function extractPageData() {
  const product = findJsonLdProduct();

  const image =
    meta("og:image") ||
    product?.image?.[0] ||
    product?.image ||
    largestVisibleImage();

  const title = meta("og:title") || product?.name || document.title;

  const price =
    product?.offers?.price ??
    product?.offers?.[0]?.price ??
    findPriceFallback();

  return {
    image,
    title: title?.trim() || null,
    price: price ? Number(price) : null,
    size: findSelectedSize(product),
    brand: findBrand(product),
    category: guessCategory(title, product?.category),
    soldOut: findSoldOut(product),
    url: window.location.href,
    store: window.location.hostname.replace(/^www\./, ""),
    hasProductData: Boolean(product),
  };
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === "SEEN_EXTRACT_PAGE_DATA") {
    sendResponse(extractPageData());
  }
  return true;
});

// ---------------------------------------------------------------------------
// Floating Seen button — a small glass affordance that appears once we're
// confident this is a single-product page, so saving never requires
// hunting for the toolbar icon. Rendered inside a Shadow DOM so the host
// page's styles can never bleed into it (or vice versa).
// ---------------------------------------------------------------------------

let floatingRoot = null;
let floatingHideTimer = null;

function ensureFloatingButton() {
  if (floatingRoot) return floatingRoot;

  const host = document.createElement("div");
  host.id = "seen-vision-host";
  host.style.cssText = "position:fixed;bottom:20px;right:20px;z-index:2147483647;";
  document.documentElement.appendChild(host);

  const shadow = host.attachShadow({ mode: "open" });
  shadow.innerHTML = `
    <style>
      .btn {
        all: initial;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 10px 16px 10px 12px;
        border-radius: 999px;
        background: rgba(255,255,255,0.85);
        backdrop-filter: blur(20px) saturate(1.6);
        -webkit-backdrop-filter: blur(20px) saturate(1.6);
        border: 1px solid rgba(255,255,255,0.6);
        box-shadow: 0 8px 32px -8px rgba(0,0,0,0.25);
        color: #171717;
        font-size: 13px;
        font-weight: 500;
        cursor: pointer;
        opacity: 0;
        transform: translateY(8px) scale(0.96);
        transition: opacity 0.25s cubic-bezier(0.16,1,0.3,1), transform 0.25s cubic-bezier(0.16,1,0.3,1);
      }
      .btn.visible { opacity: 1; transform: translateY(0) scale(1); }
      .btn:hover { box-shadow: 0 12px 36px -8px rgba(0,0,0,0.3); }
      .dot { width: 7px; height: 7px; border-radius: 999px; background: #c0432c; flex-shrink: 0; }
      .btn.saved .dot { background: #16a34a; }
      @media (prefers-color-scheme: dark) {
        .btn { background: rgba(20,20,20,0.75); border-color: rgba(255,255,255,0.1); color: #f5f5f5; }
      }
    </style>
    <button class="btn" type="button">
      <span class="dot"></span>
      <span class="label">Save to Seen</span>
    </button>
  `;

  const button = shadow.querySelector(".btn");
  button.addEventListener("click", async () => {
    button.disabled = true;
    button.querySelector(".label").textContent = "Saving…";
    const data = extractPageData();
    const response = await chrome.runtime.sendMessage({ type: "SEEN_MANUAL_CAPTURE", data });
    if (response?.ok) {
      button.classList.add("saved");
      button.querySelector(".label").textContent = response?.duplicate ? "Already saved ✓" : "Saved ✓";
      setTimeout(() => hideFloatingButton(), 2000);
    } else {
      button.querySelector(".label").textContent = response?.reason || "Couldn't save";
      button.disabled = false;
    }
  });

  floatingRoot = { host, shadow, button };
  return floatingRoot;
}

function showFloatingButton() {
  const { button } = ensureFloatingButton();
  clearTimeout(floatingHideTimer);
  requestAnimationFrame(() => button.classList.add("visible"));
}

function hideFloatingButton() {
  if (!floatingRoot) return;
  floatingRoot.button.classList.remove("visible");
  floatingHideTimer = setTimeout(() => {
    floatingRoot?.host.remove();
    floatingRoot = null;
  }, 300);
}

// ---------------------------------------------------------------------------
// Auto-scan: while shopping, quietly remember a product after the shopper
// has clearly been looking at it for a few seconds — no click needed. Only
// evaluated for pages that look confidently like a single-product page,
// and re-checked on client-side route changes (most storefronts are SPAs).
// ---------------------------------------------------------------------------

const DWELL_TIME_MS = 12000; // ~12s "looked at it" gate, per the product spec (10-15s)

function isConfidentProductPage(data) {
  if (!data.image) return false;
  if (data.hasProductData) return true;
  return Boolean(data.title && data.price);
}

let lastCheckedUrl = null;
let dwellTimer = null;

async function evaluatePage() {
  if (window.location.href === lastCheckedUrl) return;
  lastCheckedUrl = window.location.href;
  clearTimeout(dwellTimer);
  hideFloatingButton();

  const { seenToken } = await chrome.storage.sync.get(["seenToken"]);
  if (!seenToken) return;

  const data = extractPageData();
  if (!isConfidentProductPage(data)) return;

  // Show the manual-save affordance right away — this doesn't depend on
  // Auto Save being enabled at all.
  showFloatingButton();

  // Auto Save, if enabled, only fires after the dwell window and after the
  // background worker confirms this page passes the user's actual rules
  // (category/brand/budget/site/sold-out/pause) — see background.js.
  dwellTimer = setTimeout(async () => {
    if (window.location.href !== lastCheckedUrl) return; // navigated away during dwell
    chrome.runtime.sendMessage({ type: "SEEN_AUTO_CAPTURE_CANDIDATE", data });
  }, DWELL_TIME_MS);
}

// Initial load.
evaluatePage();

// Most storefronts are single-page apps — the URL changes without a full
// reload when a shopper opens a product. Patch history + listen for
// popstate so we re-check after client-side navigation settles.
for (const method of ["pushState", "replaceState"]) {
  const original = history[method];
  history[method] = function (...args) {
    const result = original.apply(this, args);
    window.dispatchEvent(new Event("seen:locationchange"));
    return result;
  };
}
window.addEventListener("popstate", () => window.dispatchEvent(new Event("seen:locationchange")));
window.addEventListener("seen:locationchange", () => {
  // Give the SPA a moment to render the new product's content/meta tags.
  setTimeout(evaluatePage, 1200);
});
