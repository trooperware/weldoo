import { feedVideoColumns } from "@/lib/feed/video";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Tables } from "@/types/database";
import type { RepostOriginal } from "@/components/feed/post-repost";
import { loadMemberIdentities } from "@/lib/network/accepted-members";

export async function loadSharedPostPreviews(supabase: SupabaseClient<Database>, ids: string[]) {
  const result = new Map<string, RepostOriginal>();
  const unique = [...new Set(ids)];
  for (let offset = 0; offset < unique.length; offset += 100) {
    const { data, error } = await supabase.from("posts").select(feedVideoColumns("id, author_profile_id, body, image_url, image_urls")).in("id", unique.slice(offset, offset + 100)).eq("status", "published");
    if (error) throw new Error("Could not load shared posts.");
    const posts = (data ?? []) as Pick<Tables<"posts">, "id" | "author_profile_id" | "body" | "image_url" | "image_urls" | "video_path">[];
    const authors = await loadMemberIdentities(supabase, posts.map((post) => post.author_profile_id));
    for (const post of posts) {
      const author = authors.get(post.author_profile_id);
      if (author) result.set(post.id, { id: post.id, author: author.display_name, headline: author.headline, avatar: author.avatar_url, body: post.body.trim() || (post.image_urls?.length || post.image_url || post.video_path ? "" : "Reposted a publication"), videoPath: post.video_path, image: post.image_urls?.[0] ?? post.image_url });
    }
  }
  return result;
}
