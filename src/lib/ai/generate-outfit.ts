import { z } from "zod";

export const GeneratedOutfitSchema = z.object({
  name: z.string(),
  occasion: z.string().nullable(),
  reasoning: z.string(),
  items: z.array(
    z.object({
      itemId: z.string(),
      role: z.enum(["top", "bottom", "dress", "outerwear", "shoes", "bag", "accessory"]),
    })
  ),
});

export type GeneratedOutfit = z.infer<typeof GeneratedOutfitSchema>;

export interface ClosetItemSummary {
  id: string;
  title: string | null;
  brand: string | null;
  category: string | null;
  subcategory: string | null;
  color: string | null;
}

const SYSTEM_PROMPT = `You are a professional personal stylist for Seen, a wardrobe app. You will be given the
user's actual closet as a JSON list of items (id, title, brand, category, subcategory, color) and a request
describing an occasion or vibe.

Rules:
- You may ONLY use item ids that appear in the provided closet list. Never invent an id, title, or item —
  if the closet doesn't have something you'd normally reach for (e.g. no shoes), simply leave that role out
  rather than fabricating an item.
- Build one cohesive outfit: typically a top+bottom OR a dress, plus shoes and optionally outerwear/a bag/an
  accessory — but only from what actually exists in the closet. 2-6 items total.
- Do not repeat an item id.
- "name" is a short, appealing outfit name (e.g. "Weekend in the City").
- "occasion" is a short tag for what this fits (e.g. "date night"), or null if the request didn't imply one.
- "reasoning" is one or two sentences on why these pieces work together, written for the user.
- If the closet has fewer than 2 usable items, or nothing suits the request at all, return an empty "items"
  array and explain why in "reasoning" — never force a mismatched outfit together.
Return ONLY JSON matching the schema — no prose outside the JSON.`;

const RESPONSE_JSON_SCHEMA = {
  name: "generated_outfit",
  strict: true,
  schema: {
    type: "object",
    additionalProperties: false,
    properties: {
      name: { type: "string" },
      occasion: { type: ["string", "null"] },
      reasoning: { type: "string" },
      items: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          properties: {
            itemId: { type: "string" },
            role: {
              type: "string",
              enum: ["top", "bottom", "dress", "outerwear", "shoes", "bag", "accessory"],
            },
          },
          required: ["itemId", "role"],
        },
        maxItems: 6,
      },
    },
    required: ["name", "occasion", "reasoning", "items"],
  },
};

/**
 * Asks an LLM to assemble an outfit from the user's real, already-saved
 * closet. Grounded strictly in the provided item ids — the caller must
 * still re-validate every returned itemId against the actual closet
 * before persisting (see validateGeneratedOutfit) so a model slip can
 * never create a phantom outfit item.
 */
export async function generateOutfit(
  prompt: string,
  closet: ClosetItemSummary[]
): Promise<GeneratedOutfit | null> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey || closet.length === 0) return null;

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
          {
            role: "user",
            content: `Closet:\n${JSON.stringify(closet)}\n\nRequest: ${prompt || "Put together a versatile everyday outfit."}`,
          },
        ],
        response_format: { type: "json_schema", json_schema: RESPONSE_JSON_SCHEMA },
        temperature: 0.6,
      }),
    });

    if (!res.ok) {
      console.error("Outfit generation failed", res.status, await res.text().catch(() => ""));
      return null;
    }

    const data = await res.json();
    const raw = data.choices?.[0]?.message?.content;
    if (!raw) return null;

    const parsed = GeneratedOutfitSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch (err) {
    console.error("Outfit generation errored", err);
    return null;
  }
}

/** Strips any item id the model returned that isn't actually in the
 * caller's closet — the last line of defense against a hallucinated or
 * malformed id before anything is written to the database. */
export function validateGeneratedOutfit(outfit: GeneratedOutfit, closet: ClosetItemSummary[]): GeneratedOutfit {
  const validIds = new Set(closet.map((i) => i.id));
  const seen = new Set<string>();
  return {
    ...outfit,
    items: outfit.items.filter((i) => {
      if (!validIds.has(i.itemId) || seen.has(i.itemId)) return false;
      seen.add(i.itemId);
      return true;
    }),
  };
}
