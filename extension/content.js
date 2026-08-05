// Runs on every page. Extracts the most likely product image, title,
// price, and store name so the popup can prefill a save without the user
// typing anything. Responds to a one-off message from popup.js/background.js.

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
    url: window.location.href,
    store: window.location.hostname.replace(/^www\./, ""),
  };
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === "SEEN_EXTRACT_PAGE_DATA") {
    sendResponse(extractPageData());
  }
  return true;
});
