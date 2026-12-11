import { featureEnabled } from "@/lib/features";
import { PUBLIC_IMAGE_CACHE_SECONDS } from "@/lib/response-cache";
import { NextResponse } from "next/server";
import sharp from "sharp";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Database, Tables } from "@/types/database";

export const runtime = "nodejs";
const headers = { "Cache-Control": "private, no-store" };
function fail(message: string, status: number) {
  return NextResponse.json({ status: "error", message }, { status, headers });
}

export async function POST(request: Request) {
  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (!user || authError) return fail("Sign in to update your photo.", 401);
    const { data: profile, error: profileError } = await supabase.from("profiles")
      .select("profile_type, status, onboarding_completed").eq("id", user.id).maybeSingle();
    if (profileError) return fail("Could not verify your profile.", 503);
    const currentProfile = profile as Pick<Tables<"profiles">, "profile_type" | "status" | "onboarding_completed"> | null;
    if (!currentProfile || currentProfile.status !== "active" || !currentProfile.onboarding_completed || !["professional", "company", "training_provider"].includes(currentProfile.profile_type)) return fail("An active, complete profile is required.", 403);
    if (!featureEnabled("PROFILE_PHOTO_V23")) return fail("Photo saving requires the profile update to be enabled. Your current photo has not changed.", 409);
    if (Number(request.headers.get("content-length")) > 6 * 1024 * 1024) return fail("Use a JPG, PNG or WebP image of 5 MB or less.", 413);
    const form = await request.formData();
    const file = form.get("photo");
    if (!(file instanceof File) || !["image/jpeg", "image/png", "image/webp"].includes(file.type) || !file.size || file.size > 5 * 1024 * 1024) return fail("Use a JPG, PNG or WebP image of 5 MB or less.", 400);
    let encoded: Buffer;
    try {
      const image = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 64_000_000 });
      const metadata = await image.metadata();
      if (!["jpeg", "png", "webp"].includes(metadata.format ?? "")) return fail("Use a valid JPG, PNG or WebP image.", 400);
      encoded = await image.rotate().resize({ width: 512, height: 512, fit: "inside", withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
    } catch { return fail("This image could not be read. Choose another JPG, PNG or WebP file.", 400); }
    if (encoded.length > 2 * 1024 * 1024) return fail("This image could not be prepared. Choose another photo.", 400);
    const path = `${user.id}/${crypto.randomUUID()}.webp`;
    const bucket = supabase.storage.from("avatars");
    const { error: uploadError } = await bucket.upload(path, encoded, { contentType: "image/webp", cacheControl: PUBLIC_IMAGE_CACHE_SECONDS, upsert: false });
    if (uploadError) return fail("Could not upload your photo. Your selection is still available.", 503);
    const url = bucket.getPublicUrl(path).data.publicUrl;
    const args: Database["public"]["Functions"]["save_profile_photo_v23"]["Args"] = { photo_url: url };
    const { error: saveError } = await supabase.rpc("save_profile_photo_v23", args as never);
    if (saveError) {
      await bucket.remove([path]).catch(() => undefined);
      return fail(saveError.code === "PGRST202" ? "Photo saving requires the database update. Your current photo has not changed." : "Could not save your photo. Your current photo has not changed.", saveError.code === "PGRST202" ? 503 : 400);
    }
    return NextResponse.json({ status: "success", url }, { headers });
  } catch { return fail("Photo saving could not be confirmed. Reopen your profile to check it before trying again.", 503); }
}
