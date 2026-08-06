import { z } from "zod";

const CATEGORY_VALUES = [
  "outerwear",
  "tops",
  "bottoms",
  "dresses",
  "shoes",
  "accessories",
  "bags",
  "activewear",
  "swimwear",
  "other",
] as const;

export const ParsedSearchQuerySchema = z.object({
  category: z.enum(CATEGORY_VALUES).nullable(),
  priceMin: z.number().nullable(),
  priceMax: z.number().nullable(),
  favoritesOnly: z.boolean(),
  /** The descriptive remainder to embed for vector search — style, color,
   * material, vibe, occasion — with the structured filters above stripped
   * out so the embedding isn't diluted by "under $100" or "shoes". */
  semanticQuery: z.string(),
});

export type ParsedSearchQuery = z.infer<typeof ParsedSearchQuerySchema>;

const SYSTEM_PROMPT = `You turn a shopper's natural-language search of their own saved-clothing closet into
structured filters plus a cleaned semantic query, for Seen (a wardrobe-inspiration app).
Rules:
- "category" is one of the allowed enum values, ONLY if the query clearly implies a single garment
  type (e.g. "shoes", "dress", "jacket" implies outerwear). Otherwise null. Never guess.
- "priceMin"/"priceMax" are USD numbers parsed from phrases like "under $100" (priceMax: 100),
  "over $50" (priceMin: 50), "between $50 and $150" (both), "$200 or less" (priceMax: 200).
  null when no price constraint is present.
- "favoritesOnly" is true only if the query explicitly mentions favorites/loved/starred items.
- "semanticQuery" is the query rewritten as a short descriptive phrase (color, style, material,
  brand, vibe, occasion) with the price/category/favorites phrases removed. If nothing descriptive
  remains, reuse the most meaningful words from the original query rather than returning empty.
Return ONLY JSON matching the schema — no prose.`;

const RESPONSE_JSON_SCHEMA = {
  name: "parsed_search_query",
  strict: true,
  schema: {
    type: "object",
    additionalProperties: false,
    properties: {
      category: { type: ["string", "null"], enum: [...CATEGORY_VALUES, null] },
      priceMin: { type: ["number", "null"] },
      priceMax: { type: ["number", "null"] },
      favoritesOnly: { type: "boolean" },
      semanticQuery: { type: "string" },
    },
    required: ["category", "priceMin", "priceMax", "favoritesOnly", "semanticQuery"],
  },
};

/**
 * Parses a free-form search query ("red dresses under $150 from the sale
 * rack I've favorited") into hard filters (category / price range /
 * favorites) plus a cleaned phrase for embedding-based semantic search.
 * Returns null when no AI key is configured or the call fails — callers
 * fall back to treating the whole query as the semantic text with no
 * extracted filters.
 */
export async function parseSearchQuery(query: string): Promise<ParsedSearchQuery | null> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey || !query.trim()) return null;

  const model = process.env.OPENAI_TEXT_MODEL || "gpt-4o-mini";

  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: query },
        ],
        response_format: { type: "json_schema", json_schema: RESPONSE_JSON_SCHEMA },
        temperature: 0,
      }),
    });

    if (!res.ok) {
      console.error("Search query parsing failed", res.status, await res.text().catch(() => ""));
      return null;
    }

    const data = await res.json();
    const raw = data.choices?.[0]?.message?.content;
    if (!raw) return null;

    const parsed = ParsedSearchQuerySchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch (err) {
    console.error("Search query parsing errored", err);
    return null;
  }
}
