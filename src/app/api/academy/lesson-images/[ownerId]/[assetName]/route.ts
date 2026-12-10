import {premiumResponse} from "@/lib/plans/freemium";
import {academyCatalogEnabled} from '@/lib/academy/catalog';
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { EVENT_COVER_MAX_BYTES, EVENT_COVER_PATH } from "@/lib/events/covers";

export const runtime = "nodejs";
export async function GET(_request: Request, { params }: { params: Promise<{ ownerId: string; assetName: string }> }) {
  const denied=await premiumResponse(); if(denied)return denied;
  const { ownerId, assetName } = await params;
  const path = `${ownerId}/${assetName}`;
  const headers = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };
  if (!academyCatalogEnabled() || !EVENT_COVER_PATH.test(path)) return new Response(null, { status: 404, headers });
  try {
    const { data, error } = await (await createSupabaseServerClient()).storage.from('academy-lesson-images').download(path);
    // Private Storage applies object RLS for the current session, including guests reading published events.
    if (error || !data || !data.size || data.size > EVENT_COVER_MAX_BYTES) return new Response(null, { status: 404, headers });
    return new Response(await data.arrayBuffer(), { headers: { ...headers, "Content-Type": "image/webp" } });
  } catch { return new Response(null, { status: 503, headers }); }
}
