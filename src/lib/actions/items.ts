"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { processUploadedImage } from "@/lib/images/process";
import { analyzeClothingImage } from "@/lib/ai/analyze";
import { buildEmbeddingInput, generateEmbedding } from "@/lib/ai/embeddings";
import type { Item, ItemSource } from "@/types/database";

export interface CreateItemResult {
  item: Item | null;
  error: string | null;
}

/**
 * Full "save an item" pipeline used by the upload dialog, the camera
 * capture flow, and (indirectly, via the same code path) the extension
 * ingestion route:
 *   1. optimize + store the image
 *   2. insert a row immediately so the UI can render it right away
 *   3. run AI analysis in the background of the request and patch the
 *      row with the detected metadata + embedding
 */
export async function createItemFromUpload(formData: FormData): Promise<CreateItemResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { item: null, error: "Not signed in." };

  const file = formData.get("file") as File | null;
  if (!file || file.size === 0) return { item: null, error: "No image provided." };
  if (file.size > 20 * 1024 * 1024) return { item: null, error: "Image is too large (max 20MB)." };

  const collectionId = (formData.get("collectionId") as string | null) || null;
  const source = ((formData.get("source") as string | null) || "upload") as ItemSource;
  const title = (formData.get("title") as string | null) || null;
  const sourceUrl = (formData.get("sourceUrl") as string | null) || null;
  const storeName = (formData.get("storeName") as string | null) || null;
  const priceRaw = formData.get("price") as string | null;
  const price = priceRaw ? Number(priceRaw) : null;

  let processed;
  try {
    const arrayBuffer = await file.arrayBuffer();
    processed = await processUploadedImage(Buffer.from(arrayBuffer));
  } catch (err) {
    console.error(err);
    return { item: null, error: "Couldn't process that image." };
  }

  const itemId = crypto.randomUUID();
  const path = `${user.id}/${itemId}.webp`;

  const { error: uploadError } = await supabase.storage
    .from("items")
    .upload(path, processed.buffer, { contentType: processed.contentType, upsert: false });

  if (uploadError) {
    console.error(uploadError);
    return { item: null, error: "Upload failed." };
  }

  const { data: publicUrlData } = supabase.storage.from("items").getPublicUrl(path);

  const { data: inserted, error: insertError } = await supabase
    .from("items")
    .insert({
      id: itemId,
      user_id: user.id,
      collection_id: collectionId,
      source,
      source_url: sourceUrl,
      store_name: storeName,
      image_url: publicUrlData.publicUrl,
      image_path: path,
      blur_data_url: processed.blurDataUrl,
      width: processed.width,
      height: processed.height,
      title,
      price,
    })
    .select()
    .single();

  if (insertError || !inserted) {
    console.error(insertError);
    return { item: null, error: "Couldn't save item." };
  }

  revalidatePath("/dashboard");

  // Best-effort AI enrichment — never block the save on it failing.
  try {
    const analysis = await analyzeClothingImage(publicUrlData.publicUrl);

    if (analysis) {
      const embeddingInput = buildEmbeddingInput({
        title: analysis.title ?? title,
        brand: analysis.brand,
        category: analysis.category,
        subcategory: analysis.subcategory,
        color: analysis.color,
        material: analysis.material,
        pattern: analysis.pattern,
        storeName,
        tags: analysis.tags,
      });
      const embedding = await generateEmbedding(embeddingInput);

      const { data: updated } = await supabase
        .from("items")
        .update({
          title: inserted.title ?? analysis.title,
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
          ai_confidence: analysis.confidence,
          ai_processed_at: new Date().toISOString(),
          ai_raw_response: analysis,
          tags: analysis.tags,
          ...(embedding ? { embedding } : {}),
        })
        .eq("id", itemId)
        .select()
        .single();

      await supabase.from("ai_metadata").insert({
        item_id: itemId,
        user_id: user.id,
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

      revalidatePath("/dashboard");
      return { item: updated ?? inserted, error: null };
    }
  } catch (err) {
    console.error("AI enrichment failed", err);
  }

  return { item: inserted, error: null };
}

export async function toggleFavorite(itemId: string, favorite: boolean) {
  const supabase = await createClient();
  const { error } = await supabase.from("items").update({ is_favorite: favorite }).eq("id", itemId);
  if (error) throw new Error(error.message);
  revalidatePath("/dashboard");
  revalidatePath("/saved");
}

export async function moveItemToCollection(itemId: string, collectionId: string | null) {
  const supabase = await createClient();
  const { error } = await supabase.from("items").update({ collection_id: collectionId }).eq("id", itemId);
  if (error) throw new Error(error.message);
  revalidatePath("/dashboard");
  revalidatePath("/collections");
}

export async function archiveItem(itemId: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("items").update({ is_archived: true }).eq("id", itemId);
  if (error) throw new Error(error.message);
  revalidatePath("/dashboard");
}

export async function deleteItem(itemId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not signed in.");

  const { data: item } = await supabase.from("items").select("image_path").eq("id", itemId).single();

  await supabase.from("items").delete().eq("id", itemId);
  if (item?.image_path) {
    await supabase.storage.from("items").remove([item.image_path]);
  }
  revalidatePath("/dashboard");
}

export async function bulkDeleteItems(itemIds: string[]) {
  const supabase = await createClient();
  const { data: items } = await supabase.from("items").select("image_path").in("id", itemIds);

  await supabase.from("items").delete().in("id", itemIds);

  const paths = (items ?? []).map((i) => i.image_path).filter((p): p is string => !!p);
  if (paths.length) await supabase.storage.from("items").remove(paths);

  revalidatePath("/dashboard");
}

export async function bulkMoveItems(itemIds: string[], collectionId: string | null) {
  const supabase = await createClient();
  const { error } = await supabase.from("items").update({ collection_id: collectionId }).in("id", itemIds);
  if (error) throw new Error(error.message);
  revalidatePath("/dashboard");
  revalidatePath("/collections");
}
