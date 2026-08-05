/**
 * Generates a 1536-dim embedding (matching the `vector(1536)` column in
 * the items table) for semantic search. Returns null when OPENAI_API_KEY
 * isn't configured so callers can degrade gracefully to keyword search.
 */
export async function generateEmbedding(text: string): Promise<number[] | null> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey || !text.trim()) return null;

  const res = await fetch("https://api.openai.com/v1/embeddings", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: "text-embedding-3-small",
      input: text.slice(0, 8000),
    }),
  });

  if (!res.ok) {
    console.error("Embedding generation failed", res.status, await res.text().catch(() => ""));
    return null;
  }

  const data = await res.json();
  return data.data?.[0]?.embedding ?? null;
}

/** Builds the text blob embedded for an item, combining every searchable field. */
export function buildEmbeddingInput(fields: {
  title?: string | null;
  brand?: string | null;
  category?: string | null;
  subcategory?: string | null;
  color?: string | null;
  material?: string | null;
  pattern?: string | null;
  storeName?: string | null;
  tags?: string[] | null;
}) {
  return [
    fields.title,
    fields.brand,
    fields.category,
    fields.subcategory,
    fields.color,
    fields.material,
    fields.pattern,
    fields.storeName,
    ...(fields.tags ?? []),
  ]
    .filter(Boolean)
    .join(", ");
}
