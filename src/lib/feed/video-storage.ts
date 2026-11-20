import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { isPostVideoPath, POST_VIDEO_BUCKET, POST_VIDEO_MAX_BYTES, POST_VIDEO_TYPES, videoContainerMatches } from "./video";
export async function validateOwnedPostVideo(supabase: SupabaseClient<Database>, owner: string, path: string) {
  if (!isPostVideoPath(path) || path.split("/")[0] !== owner) throw new Error("Choose a video uploaded by your account.");
  const bucket = supabase.storage.from(POST_VIDEO_BUCKET);
  const { data: info, error } = await bucket.info(path);
  const mime = info?.contentType ?? "";
  if (error || !info || !info.size || info.size > POST_VIDEO_MAX_BYTES || POST_VIDEO_TYPES[mime] !== path.split(".").at(-1)) throw new Error("Choose a supported video of 10 MB or less.");
  const { data: file, error: downloadError } = await bucket.download(path);
  if (downloadError || !file || file.size !== info.size || !videoContainerMatches(new Uint8Array(await file.slice(0, 64).arrayBuffer()), mime)) throw new Error("The uploaded file is not a valid video.");
}
