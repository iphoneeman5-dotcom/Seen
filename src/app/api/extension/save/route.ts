import { NextRequest, NextResponse } from "next/server";
import { authenticateExtensionRequest } from "@/lib/extension/auth";
import { processUploadedImage, fetchImageBuffer } from "@/lib/images/process";
import { computePerceptualHash } from "@/lib/images/phash";
import { findDuplicateItem } from "@/lib/items/duplicate-detection";
import { analyzeClothingImage } from "@/lib/ai/analyze";
import { buildEmbeddingInput, generateEmbedding } from "@/lib/ai/embeddings";
import type { ItemSource } from "@/types/database";

export const maxDuration = 60;

interface SavePayload {
  imageUrl: string;
  title?: string;
  price?: number;
  url: string;
  store?: string;
  source?: ItemSource;
  /** Size the shopper had selected on the source page, if detectable. */
  size?: string;
}

/**
 * Ingestion endpoint for the Chrome extension (and, by the same contract,
 * any future Safari extension or mobile share-sheet). Authenticates via a
 * long-lived extension token instead of a Supabase session cookie, since
 * the calling context is a background service worker with no browser
 * session for our app's origin.
 */
export async function POST(request: NextRequest) {
  const auth = await authenticateExtensionRequest(request);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const { admin, tokenRow } = auth;

  let body: SavePayload;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (!body.imageUrl || !body.url) {
    return NextResponse.json({ error: "imageUrl and url are required." }, { status: 400 });
  }

  await admin.from("extension_tokens").update({ last_used_at: new Date().toISOString() }).eq("id", tokenRow.id);

  // Queue immediately as a saved_link so the extension gets a fast response
  // even before image processing / AI analysis finish.
  const { data: savedLink } = await admin
    .from("saved_links")
    .insert({
      user_id: tokenRow.user_id,
      url: body.url,
      title: body.title ?? null,
      image_url: body.imageUrl,
      price: body.price ?? null,
      store_name: body.store ?? null,
      source: body.source ?? "chrome",
      status: "processing",
    })
    .select()
    .single();

  try {
    const imageBuffer = await fetchImageBuffer(body.imageUrl);
    const [processed, imagePhash] = await Promise.all([
      processUploadedImage(imageBuffer),
      computePerceptualHash(imageBuffer).catch(() => null),
    ]);

    const duplicate = await findDuplicateItem(admin, tokenRow.user_id, {
      sourceUrl: body.url,
      imagePhash,
    }).catch(() => null);

    if (duplicate) {
      if (savedLink) {
        await admin
          .from("saved_links")
          .update({ status: "processed", item_id: duplicate.item.id, processed_at: new Date().toISOString() })
          .eq("id", savedLink.id);
      }
      return NextResponse.json({ item: duplicate.item, duplicate: true }, { status: 200 });
    }

    const itemId = crypto.randomUUID();
    const path = `${tokenRow.user_id}/${itemId}.webp`;

    const { error: uploadError } = await admin.storage
      .from("items")
      .upload(path, processed.buffer, { contentType: processed.contentType });
    if (uploadError) throw new Error(uploadError.message);

    const { data: publicUrlData } = admin.storage.from("items").getPublicUrl(path);

    const { data: item, error: insertError } = await admin
      .from("items")
      .insert({
        id: itemId,
        user_id: tokenRow.user_id,
        source: body.source ?? "chrome",
        source_url: body.url,
        store_name: body.store ?? null,
        image_url: publicUrlData.publicUrl,
        image_path: path,
        blur_data_url: processed.blurDataUrl,
        width: processed.width,
        height: processed.height,
        title: body.title ?? null,
        price: body.price ?? null,
        size: body.size?.trim() || null,
        image_phash: imagePhash,
      })
      .select()
      .single();

    if (insertError || !item) throw new Error(insertError?.message ?? "Insert failed");

    if (savedLink) {
      await admin
        .from("saved_links")
        .update({ status: "processed", item_id: item.id, processed_at: new Date().toISOString() })
        .eq("id", savedLink.id);
    }

    // Fire-and-forget AI enrichment — the extension doesn't wait on this.
    analyzeClothingImage(publicUrlData.publicUrl)
      .then(async (analysis) => {
        if (!analysis) return;
        const embedding = await generateEmbedding(
          buildEmbeddingInput({
            title: analysis.title ?? body.title,
            brand: analysis.brand,
            category: analysis.category,
            subcategory: analysis.subcategory,
            color: analysis.color,
            material: analysis.material,
            pattern: analysis.pattern,
            storeName: body.store,
            tags: analysis.tags,
          })
        );

        // The extension only sends a size when it found one selected on the
        // page. Once we know the item's category, backfill from the user's
        // own default_sizes (falling back to their general default) so the
        // item still has a usable size instead of sitting blank.
        let resolvedSize = body.size?.trim() || null;
        if (!resolvedSize) {
          const { data: profile } = await admin
            .from("profiles")
            .select("default_sizes")
            .eq("id", tokenRow.user_id)
            .single();
          const defaults = (profile?.default_sizes ?? {}) as Record<string, string>;
          resolvedSize = defaults[analysis.category] || defaults.general || null;
        }

        await admin
          .from("items")
          .update({
            title: item.title ?? analysis.title,
            brand: analysis.brand,
            category: analysis.category,
            subcategory: analysis.subcategory,
            size: resolvedSize,
            color: analysis.color,
            color_hex: analysis.colorHex,
            material: analysis.material,
            pattern: analysis.pattern,
            gender: analysis.gender,
            price_estimate_low: analysis.priceEstimateLow,
            price_estimate_high: analysis.priceEstimateHigh,
            ai_confidence: analysis.confidence,
            ai_processed_at: new Date().toISOString(),
            ai_raw_response: analysis,
            tags: analysis.tags,
            ...(embedding ? { embedding } : {}),
          })
          .eq("id", item.id);

        await admin.from("ai_metadata").insert({
          item_id: item.id,
          user_id: tokenRow.user_id,
          model: process.env.OPENAI_VISION_MODEL || "gpt-4o-mini",
          brand: analysis.brand,
          category: analysis.category,
          subcategory: analysis.subcategory,
          color: analysis.color,
          color_hex: analysis.colorHex,
          material: analysis.material,
          pattern: analysis.pattern,
          gender: analysis.gender,
          price_estimate_low: analysis.priceEstimateLow,
          price_estimate_high: analysis.priceEstimateHigh,
          confidence: analysis.confidence,
          tags: analysis.tags,
          raw_response: analysis,
        });
      })
      .catch((err) => console.error("Extension AI enrichment failed", err));

    return NextResponse.json({ item }, { status: 201 });
  } catch (err) {
    console.error(err);
    if (savedLink) {
      await admin
        .from("saved_links")
        .update({ status: "failed", error: (err as Error).message })
        .eq("id", savedLink.id);
    }
    return NextResponse.json({ error: "Failed to save item." }, { status: 500 });
  }
}
