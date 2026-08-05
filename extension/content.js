// Runs on every page. Extracts the most likely product image, title,
// price, size, and store name so the popup can prefill a save without the
// user typing anything — and, when auto-save is enabled, so we can save a
// product page on its own the moment the shopper lands on it.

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

  const size = findSelectedSize(product);

  return {
    image,
    title: title?.trim() || null,
    price: price ? Number(price) : null,
    size,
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
// Auto-scan: while shopping, quietly remember a product the moment the
// shopper is clearly looking at it — no click needed. Only fires for pages
// that look confidently like a single-product page (an og:image plus either
// real Product structured data or a title + price), and only once per page
// (re-checked on client-side route changes, since most storefronts are SPAs).
// ---------------------------------------------------------------------------

function isConfidentProductPage(data) {
  if (!data.image) return false;
  if (data.hasProductData) return true;
  return Boolean(data.title && data.price);
}

let lastCheckedUrl = null;

async function maybeAutoCapture() {
  if (window.location.href === lastCheckedUrl) return;
  lastCheckedUrl = window.location.href;

  const { seenToken, autoSaveEnabled } = await chrome.storage.sync.get(["seenToken", "autoSaveEnabled"]);
  if (!seenToken || !autoSaveEnabled) return;

  const data = extractPageData();
  if (!isConfidentProductPage(data)) return;

  chrome.runtime.sendMessage({ type: "SEEN_AUTO_CAPTURE", data });
}

// Initial load.
maybeAutoCapture();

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
  setTimeout(maybeAutoCapture, 1200);
});
