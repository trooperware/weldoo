import { PUBLIC_IMAGE_CACHE_SECONDS } from "@/lib/response-cache";
import { NextResponse } from "next/server";
import sharp from "sharp";
import { z } from "zod";
import { profileCoverEnabled } from "@/lib/profile/cover";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Database, Tables } from "@/types/database";

export const runtime = "nodejs";
const headers = { "Cache-Control": "private, no-store" };
function fail(message: string, status: number) { return NextResponse.json({ status: "error", message }, { status, headers }); }

export async function POST(request: Request) {
  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (!user || authError) return fail("Sign in to update your cover.", 401);
    const { data, error } = await supabase.from("profiles").select("profile_type, status, onboarding_completed, cover_url").eq("id", user.id).maybeSingle();
    if (error) return fail("Could not verify your profile.", 503);
    const profile = data as Pick<Tables<"profiles">, "profile_type" | "status" | "onboarding_completed" | "cover_url"> | null;
    if (!profile || profile.status !== "active" || !profile.onboarding_completed || !["professional", "company", "training_provider"].includes(profile.profile_type)) return fail("An active, complete profile is required.", 403);
    if (!profileCoverEnabled()) return fail("Cover saving requires the profile update to be enabled. Your current cover has not changed.", 409);
    if (Number(request.headers.get("content-length")) > 6 * 1024 * 1024) return fail("Use a JPG, PNG or WebP image of 5 MB or less.", 413);
    const form = await request.formData();
    const position = z.object({ x: z.coerce.number().min(0).max(100), y: z.coerce.number().min(0).max(100) }).safeParse({ x: form.get("x") ?? 50, y: form.get("y") ?? 50 });
    if (!position.success) return fail("Choose a position within the cover preview.", 400);
    const remove = form.get("remove") === "true";
    const file = form.get("cover");
    let url = profile.cover_url;
    if (profile.profile_type !== "professional") {
      const table = profile.profile_type === "company" ? "companies" : "training_providers";
      const result = await supabase.from(table).select("cover_url").eq("owner_profile_id", user.id).maybeSingle();
      if (result.error || !result.data) return fail("Could not verify your organisation profile.", 503);
      url = (result.data as { cover_url: string | null }).cover_url;
    }
    const bucket = supabase.storage.from("covers");
    let path: string | null = null;
    if (remove) url = null;
    else if (file instanceof File && file.size) {
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024) return fail("Use a JPG, PNG or WebP image of 5 MB or less.", 400);
      let encoded: Buffer;
      try {
        const image = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 64_000_000 });
        if (!["jpeg", "png", "webp"].includes((await image.metadata()).format ?? "")) return fail("Use a valid JPG, PNG or WebP image.", 400);
        encoded = await image.rotate().resize({ width: 2000, height: 2000, fit: "inside", withoutEnlargement: true }).webp({ quality: 85 }).toBuffer();
      } catch { return fail("This image could not be read. Choose another photo.", 400); }
      if (encoded.length > 5 * 1024 * 1024) return fail("This image could not be prepared. Choose another photo.", 400);
      path = `${user.id}/${crypto.randomUUID()}.webp`;
      if ((await bucket.upload(path, encoded, { contentType: "image/webp", cacheControl: PUBLIC_IMAGE_CACHE_SECONDS, upsert: false })).error) return fail("Could not upload your cover. Your selection is still available.", 503);
      url = bucket.getPublicUrl(path).data.publicUrl;
    } else if (!url) return fail("Choose a cover photo before saving.", 400);
    const args: Database["public"]["Functions"]["save_profile_cover_v23"]["Args"] = { image_url: url, position_x: remove ? 50 : position.data.x, position_y: remove ? 50 : position.data.y };
    const saved = await supabase.rpc("save_profile_cover_v23", args as never);
    if (saved.error) {
      if (path) await bucket.remove([path]).catch(() => undefined);
      return fail(saved.error.code === "PGRST202" ? "Cover saving requires the database update. Your current cover has not changed." : "Could not save your cover. Your current cover has not changed.", saved.error.code === "PGRST202" ? 503 : 400);
    }
    return NextResponse.json({ status: "success", url, position: { x: args.position_x, y: args.position_y } }, { headers });
  } catch { return fail("Cover saving could not be confirmed. Reopen your profile to check it before trying again.", 503); }
}
