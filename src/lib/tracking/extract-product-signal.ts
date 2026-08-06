import { parse } from "node-html-parser";

export interface ProductSignal {
  price: number | null;
  currency: string | null;
  /** Overall stock state for the page's primary offer. Null when the page
   * exposed no parseable availability signal at all — never guessed. */
  inStock: boolean | null;
  /** Per-variant availability, only populated when the page's JSON-LD
   * actually lists distinct offers with a name/sku we can key on. */
  sizeAvailability: { label: string; inStock: boolean }[];
}

function findJsonLdProduct(root: ReturnType<typeof parse>): Record<string, unknown> | null {
  const scripts = root.querySelectorAll('script[type="application/ld+json"]');
  for (const script of scripts) {
    try {
      const data = JSON.parse(script.textContent || "{}");
      const items = Array.isArray(data) ? data : [data];
      for (const item of items) {
        const graph = Array.isArray(item?.["@graph"]) ? item["@graph"] : [item];
        for (const node of graph) {
          const type = node?.["@type"];
          if (type === "Product" || (Array.isArray(type) && type.includes("Product"))) {
            return node;
          }
        }
      }
    } catch {
      // Malformed JSON-LD on this page — try the next script block.
    }
  }
  return null;
}

function isInStock(availability: unknown): boolean | null {
  const value = String(availability || "");
  if (!value) return null;
  if (/OutOfStock|SoldOut/i.test(value)) return false;
  if (/InStock|LimitedAvailability|PreOrder/i.test(value)) return true;
  return null;
}

/**
 * Parses a fetched product page's HTML for the same signals the browser
 * extension reads client-side (JSON-LD `Product` schema, falling back to
 * common price selectors) — real extraction against real markup, not a
 * simulation. Returns nulls for whatever the page simply doesn't expose;
 * callers must never fabricate a value this function couldn't find.
 */
export function extractProductSignal(html: string): ProductSignal {
  const root = parse(html, { blockTextElements: { script: true, style: true } });
  const product = findJsonLdProduct(root);

  const offers = product?.offers ? (Array.isArray(product.offers) ? product.offers : [product.offers]) : [];

  let price: number | null = null;
  let currency: string | null = null;
  let inStock: boolean | null = null;
  const sizeAvailability: { label: string; inStock: boolean }[] = [];

  if (offers.length) {
    const primary = offers[0] as Record<string, unknown>;
    price = primary?.price != null ? Number(primary.price) : null;
    currency = typeof primary?.priceCurrency === "string" ? primary.priceCurrency : null;
    inStock = isInStock(primary?.availability);

    if (offers.length > 1) {
      for (const offer of offers as Record<string, unknown>[]) {
        const label = typeof offer?.name === "string" ? offer.name : typeof offer?.sku === "string" ? offer.sku : null;
        const stock = isInStock(offer?.availability);
        if (label && stock != null) sizeAvailability.push({ label, inStock: stock });
      }
    }
  }

  // Fall back to common on-page price selectors when JSON-LD had none —
  // the same heuristic the extension uses, minus DOM-only concerns like
  // element visibility (nothing meaningful to check server-side).
  if (price == null) {
    const selectors = ["[itemprop='price']", "[data-price]", ".price", ".product-price", "[class*='Price']"];
    for (const selector of selectors) {
      const el = root.querySelector(selector);
      const text = el?.getAttribute("content") || el?.textContent;
      if (text) {
        const match = text.replace(/,/g, "").match(/(\d+(\.\d{1,2})?)/);
        if (match) {
          price = parseFloat(match[1]);
          break;
        }
      }
    }
  }

  return { price, currency, inStock, sizeAvailability };
}
