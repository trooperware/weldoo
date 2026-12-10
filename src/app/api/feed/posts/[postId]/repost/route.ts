import {premiumResponse} from "@/lib/plans/freemium";
import { feedRepostsEnabled } from "@/lib/feed/reposts";
import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(request: Request, { params }: { params: Promise<{ postId: string }> }) {
  const denied=await premiumResponse(); if(denied)return denied;
  const { postId } = await params;
  const parsed = z.object({ thoughts: z.string().trim().max(5000) }).safeParse(await request.json().catch(() => null));
  if (!z.string().uuid().safeParse(postId).success || !parsed.success) return NextResponse.json({ status: "error", message: "Use 5000 characters or fewer." }, { status: 400 });
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ status: "error", message: "Sign in to repost." }, { status: 401 });
  if (!feedRepostsEnabled()) return NextResponse.json({ status: "error", message: "Repost is not available yet." }, { status: 409, headers: { "Cache-Control": "private, no-store" } });
  const { data, error } = await supabase.rpc("create_feed_repost" as never, { source_post_id: postId, thoughts: parsed.data.thoughts } as never);
  if (error) return NextResponse.json({ status: "error", message: error.code === "PGRST202" ? "Repost requires the database update before publishing." : error.code === "42501" ? "Complete your profile before reposting." : error.code === "22023" ? "The original post is no longer available." : "Could not repost. Please try again." }, { status: error.code === "PGRST202" ? 503 : 400 });
  return NextResponse.json({ status: "success", postId: data });
}
