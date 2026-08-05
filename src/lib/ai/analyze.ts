import { z } from "zod";

export const ClothingAnalysisSchema = z.object({
  brand: z.string().nullable(),
  category: z.enum([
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
  ]),
  subcategory: z.string().nullable(),
  color: z.string(),
  colorHex: z.string(),
  material: z.string().nullable(),
  pattern: z.string().nullable(),
  gender: z.enum(["men", "women", "unisex", "kids", "unknown"]),
  priceEstimateLow: z.number().nullable(),
  priceEstimateHigh: z.number().nullable(),
  confidence: z.number().min(0).max(1),
  tags: z.array(z.string()).max(10),
  title: z.string().nullable(),
});

export type ClothingAnalysis = z.infer<typeof ClothingAnalysisSchema>;

const SYSTEM_PROMPT = `You are a fashion cataloging expert for Seen, a wardrobe-inspiration app.
Given a single image of a clothing item or outfit, return a precise structured analysis.
Rules:
- "category" must be one of the allowed enum values only.
- "colorHex" is your best-guess hex code for the dominant color.
- "priceEstimateLow"/"priceEstimateHigh" are a plausible USD retail range based on the visible
  brand and quality; if you cannot tell, return null for both.
- "confidence" is your own confidence (0-1) in the overall analysis.
- "tags" are 3-8 short lowercase search keywords (style, season, occasion, silhouette).
- "title" is a short human-readable name for the item, e.g. "Oversized Wool Coat".
- If the image does not clearly contain a single dominant clothing item, still do your best
  and lower "confidence" accordingly. Never refuse.
Return ONLY JSON matching the schema — no prose.`;

const RESPONSE_JSON_SCHEMA = {
  name: "clothing_analysis",
  strict: true,
  schema: {
    type: "object",
    additionalProperties: false,
    properties: {
      brand: { type: ["string", "null"] },
      category: {
        type: "string",
        enum: [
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
        ],
      },
      subcategory: { type: ["string", "null"] },
      color: { type: "string" },
      colorHex: { type: "string" },
      material: { type: ["string", "null"] },
      pattern: { type: ["string", "null"] },
      gender: { type: "string", enum: ["men", "women", "unisex", "kids", "unknown"] },
      priceEstimateLow: { type: ["number", "null"] },
      priceEstimateHigh: { type: ["number", "null"] },
      confidence: { type: "number" },
      tags: { type: "array", items: { type: "string" }, maxItems: 10 },
      title: { type: ["string", "null"] },
    },
    required: [
      "brand",
      "category",
      "subcategory",
      "color",
      "colorHex",
      "material",
      "pattern",
      "gender",
      "priceEstimateLow",
      "priceEstimateHigh",
      "confidence",
      "tags",
      "title",
    ],
  },
};

/**
 * Runs the clothing image through a vision-capable LLM and returns
 * structured metadata. Requires OPENAI_API_KEY. If it isn't configured
 * (e.g. local dev without an AI key yet), returns null so callers can
 * store the item un-analyzed rather than fail the whole save.
 */
export async function analyzeClothingImage(imageUrl: string): Promise<ClothingAnalysis | null> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;

  const model = process.env.OPENAI_VISION_MODEL || "gpt-4o-mini";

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
          content: [
            { type: "text", text: "Analyze this clothing item." },
            { type: "image_url", image_url: { url: imageUrl } },
          ],
        },
      ],
      response_format: { type: "json_schema", json_schema: RESPONSE_JSON_SCHEMA },
      temperature: 0.2,
    }),
  });

  if (!res.ok) {
    console.error("AI analysis failed", res.status, await res.text().catch(() => ""));
    return null;
  }

  const data = await res.json();
  const raw = data.choices?.[0]?.message?.content;
  if (!raw) return null;

  const parsed = ClothingAnalysisSchema.safeParse(JSON.parse(raw));
  return parsed.success ? parsed.data : null;
}
