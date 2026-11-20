import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { feedVideoEnabled, isPostVideoPath, POST_VIDEO_BUCKET } from "@/lib/feed/video";
export async function GET(request: Request) {
  if (!feedVideoEnabled()) return new NextResponse(null, { status: 404 });
  const path = new URL(request.url).searchParams.get("path") ?? "";
  if (!isPostVideoPath(path)) return new NextResponse(null, { status: 404 });
  const supabase = await createSupabaseServerClient();
  // Storage RLS admits the owner or a viewer of a published post only.
  const { data, error } = await supabase.storage.from(POST_VIDEO_BUCKET).createSignedUrl(path, 3600);
  if (error || !data) return new NextResponse(null, { status: 404, headers: { "Cache-Control": "private, no-store" } });
  return NextResponse.redirect(data.signedUrl, { status: 307, headers: { "Cache-Control": "private, no-store" } });
}
