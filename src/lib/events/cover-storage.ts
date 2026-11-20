import sharp from "sharp";
import type { SupabaseClient } from "@supabase/supabase-js";

import { AcademyActionError } from "@/lib/academy/action-access";
import { EVENT_COVER_BUCKET, EVENT_COVER_MAX_BYTES, EVENT_COVER_PATH } from "@/lib/events/covers";
import type { Database } from "@/types/database";

export async function normalizeEventCover(file: File) {
  if (!file.size || file.size > EVENT_COVER_MAX_BYTES) throw new AcademyActionError(400, "Use an image of 3 MB or less.");
  try {
    const image = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 40_000_000, failOn: "error" });
    const meta = await image.metadata();
    if (!meta.format || !["jpeg", "png", "webp"].includes(meta.format) || file.type !== `image/${meta.format}` || (meta.pages ?? 1) > 1 || !meta.width || !meta.height || meta.width > 12000 || meta.height > 12000)
      throw new Error("Unsupported image");
    const bytes = await image.rotate().resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true }).webp({ quality: 85 }).toBuffer();
    if (bytes.length > EVENT_COVER_MAX_BYTES) throw new Error("Image too large");
    return bytes;
  } catch { throw new AcademyActionError(400, "Use a valid, still JPG, PNG or WebP image, up to 40 megapixels and 12000 pixels per side."); }
}

export async function verifyEventCover(supabase: SupabaseClient<Database>, path: string, profileId: string) {
  if (!EVENT_COVER_PATH.test(path) || !path.startsWith(`${profileId}/`)) throw new AcademyActionError(400, "Choose a cover uploaded by your centre.");
  const { data, error } = await supabase.storage.from(EVENT_COVER_BUCKET).download(path);
  if (error || !data) throw new AcademyActionError(503, "Could not verify the cover. Upload it again or retry.");
  await normalizeEventCover(new File([data], "cover.webp", { type: "image/webp" }));
}
