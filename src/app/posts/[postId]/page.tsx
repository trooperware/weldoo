import { feedVideoColumns } from "@/lib/feed/video";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { AppShell } from "@/components/app/app-shell";
import { FeedPostCard } from "@/components/feed/feed-post-card";
import { getAppShellAuth } from "@/lib/auth/session";
import { hydrateFeedPosts } from "@/lib/feed/queries";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata = { title: "Post | Weldoo" };

export default async function PostPage({ params }: { params: Promise<{ postId: string }> }) {
  const { postId } = await params;
  if (!z.string().uuid().safeParse(postId).success) notFound();
  const auth = await getAppShellAuth();
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.from("posts")
    .select(feedVideoColumns("id, author_profile_id, body, image_url, image_urls, status, tags, created_at, updated_at"))
    .eq("id", postId).eq("status", "published").maybeSingle();
  if (error) throw new Error("Could not load this post. Please try again.");
  if (!data) notFound();
  const [item] = await hydrateFeedPosts(supabase, [data], auth?.profileId);
  return <AppShell auth={auth}><main className="mx-auto max-w-[632px] px-torch-16 pb-24 pt-torch-24"><Link className="mb-torch-16 inline-flex min-h-11 items-center text-sm font-semibold text-weldoo-indigo" href="/">← Back to feed</Link><FeedPostCard item={item} viewerAvatarUrl={auth?.avatarUrl} viewerDisplayName={auth?.displayName} viewerHeadline={auth?.headline} viewerInitial={auth?.displayName?.slice(0, 1).toUpperCase() ?? "W"}/></main></AppShell>;
}
