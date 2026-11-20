import {academyCatalogEnabled} from '@/lib/academy/catalog';
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { EVENT_SPEAKER_PHOTO_BUCKET, EVENT_SPEAKER_PHOTO_MAX_BYTES, EVENT_SPEAKER_PHOTO_PATH, eventSpeakerPhotosEnabled } from "@/lib/events/speaker-photos";

export const runtime = "nodejs";
export async function GET(_request: Request, { params }: { params: Promise<{ ownerId: string; assetName: string }> }) {
  const { ownerId, assetName } = await params;
  const path = `${ownerId}/${assetName}`;
  const headers = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };
  if ((!eventSpeakerPhotosEnabled() && !academyCatalogEnabled()) || !EVENT_SPEAKER_PHOTO_PATH.test(path)) return new Response(null, { status: 404, headers });
  try {
    const { data, error } = await (await createSupabaseServerClient()).storage.from(EVENT_SPEAKER_PHOTO_BUCKET).download(path);
    // Private Storage applies object RLS for the current session, including guests reading published events.
    if (error || !data || !data.size || data.size > EVENT_SPEAKER_PHOTO_MAX_BYTES) return new Response(null, { status: 404, headers });
    return new Response(await data.arrayBuffer(), { headers: { ...headers, "Content-Type": "image/webp" } });
  } catch { return new Response(null, { status: 503, headers }); }
}
