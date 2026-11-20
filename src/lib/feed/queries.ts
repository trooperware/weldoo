import { readFeedPage } from "./page-query";
import { feedVideoColumns } from "@/lib/feed/video";
import { feedRepostsEnabled } from "@/lib/feed/reposts";
import { eventCoversEnabled } from "@/lib/events/covers";
import { eventFeedSharingEnabled, sharedEventPreview, type SharedEventPreview } from "@/lib/events/feed-sharing";
import type { AcademyItem } from "@/lib/academy/queries";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Tables } from "@/types/database";
import type { FeedComment, FeedPost } from "@/components/feed/feed-post-card";

type PostRow = Tables<"posts">;
type ProfileRow = Tables<"profiles">;
type LikeRow = Tables<"likes">;
type CommentRow = Tables<"comments">;
type SavedItemRow = Tables<"saved_items">;

export const FEED_PAGE_SIZE = 5;
const COMMENT_PREVIEW_LIMIT = 4;

type CommentCountRow = {
  comment_count: number;
  post_id: string;
};

type FeedSupabaseClient = SupabaseClient<Database>;

function countByPostId(rows: Array<{ post_id: string }>) {
  return rows.reduce<Record<string, number>>((counts, row) => {
    counts[row.post_id] = (counts[row.post_id] ?? 0) + 1;
    return counts;
  }, {});
}

function isMissingFeedRpc(error: { code?: string; message?: string } | null | undefined) {
  return (
    error?.code === "PGRST202" ||
    Boolean(error?.message?.includes("schema cache") && error.message.includes("feed_comment"))
  );
}

async function getCommentPreviewRows(supabase: FeedSupabaseClient, postIds: string[]) {
  const commentsResult = await supabase.rpc("feed_comment_preview" as never, {
    preview_limit: COMMENT_PREVIEW_LIMIT,
    target_post_ids: postIds,
  } as never);

  if (!commentsResult.error) {
    return (commentsResult.data ?? []) as CommentRow[];
  }

  if (!isMissingFeedRpc(commentsResult.error)) {
    throw new Error(commentsResult.error.message);
  }

  const fallbackResult = await supabase
    .from("comments")
    .select("id, post_id, author_profile_id, body, status, created_at, updated_at")
    .eq("status", "published")
    .in("post_id", postIds)
    .order("post_id", { ascending: true })
    .order("created_at", { ascending: false })
    .order("id", { ascending: false });

  if (fallbackResult.error) {
    throw new Error(fallbackResult.error.message);
  }

  const perPostCount: Record<string, number> = {};

  return ((fallbackResult.data ?? []) as CommentRow[])
    .filter((comment) => {
    perPostCount[comment.post_id] = (perPostCount[comment.post_id] ?? 0) + 1;
    return perPostCount[comment.post_id] <= COMMENT_PREVIEW_LIMIT;
    })
    .sort((a, b) => {
      if (a.post_id !== b.post_id) return a.post_id.localeCompare(b.post_id);
      const createdAtDiff =
        new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      return createdAtDiff || a.id.localeCompare(b.id);
    });
}

async function getCommentCountRows(supabase: FeedSupabaseClient, postIds: string[]) {
  const commentCountsResult = await supabase.rpc("feed_comment_counts" as never, {
    target_post_ids: postIds,
  } as never);

  if (!commentCountsResult.error) {
    return (commentCountsResult.data ?? []) as CommentCountRow[];
  }

  if (!isMissingFeedRpc(commentCountsResult.error)) {
    throw new Error(commentCountsResult.error.message);
  }

  const fallbackResult = await supabase
    .from("comments")
    .select("post_id")
    .eq("status", "published")
    .in("post_id", postIds);

  if (fallbackResult.error) {
    throw new Error(fallbackResult.error.message);
  }

  return Object.entries(countByPostId((fallbackResult.data ?? []) as Array<{ post_id: string }>))
    .map(([post_id, comment_count]) => ({ comment_count, post_id }));
}

function groupCommentsByPostId(
  comments: CommentRow[],
  profiles: Record<string, ProfileRow>,
  currentUserId?: string | null,
) {
  return comments.reduce<Record<string, FeedComment[]>>((byPost, comment) => {
    byPost[comment.post_id] = byPost[comment.post_id] ?? [];
    byPost[comment.post_id].push({
      author: profiles[comment.author_profile_id]
        ? {
            avatar_url: profiles[comment.author_profile_id].avatar_url,
            display_name: profiles[comment.author_profile_id].display_name,
            headline: profiles[comment.author_profile_id].headline,
            id: profiles[comment.author_profile_id].id,
          }
        : null,
      canDelete: currentUserId === comment.author_profile_id,
      comment,
    });
    return byPost;
  }, {});
}

export async function getFeedPage(page: number, currentUserId?: string | null) {
  const safePage = Number.isSafeInteger(page) && page > 0 ? page : 1;
  try { return await readFeedPage(safePage, FEED_PAGE_SIZE, currentUserId); }
  catch (error) {
    if (!(error instanceof Error) || !('code' in error) || !['PGRST200','PGRST205','42P01'].includes(String(error.code))) throw error;
    console.warn('[feed] legacy relation fallback', error.code);
    return getFeedPageLegacy(safePage, currentUserId);
  }
}

async function getFeedPageLegacy(page: number, currentUserId?: string | null) {
  const supabase = await createSupabaseServerClient();
  const safePage = Number.isSafeInteger(page) && page > 0 ? page : 1;
  const from = (safePage - 1) * FEED_PAGE_SIZE;
  const to = from + FEED_PAGE_SIZE;

  const { data: postsData, error: postsError } = await supabase
    .from("posts")
    .select(feedVideoColumns("id, author_profile_id, body, image_url, image_urls, status, tags, created_at, updated_at"))
    .eq("status", "published")
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range(from, to);

  if (postsError) {
    throw new Error(postsError.message);
  }

  const fetchedPosts = (postsData ?? []) as PostRow[];
  const posts = fetchedPosts.slice(0, FEED_PAGE_SIZE);
  return {
    hasNextPage: fetchedPosts.length > FEED_PAGE_SIZE,
    items: await hydrateFeedPosts(supabase, posts, currentUserId),
    page: safePage,
  };
}

// Shared, bounded post presentation for Home and private activity pages.
export async function hydrateFeedPosts(supabase: FeedSupabaseClient, posts: PostRow[], currentUserId?: string | null, includeReposts = true): Promise<FeedPost[]> {
  if (!posts.length) return [];
  const reposts = new Map<string, FeedPost | null>();
  const sharedEvents = new Map<string, SharedEventPreview | null>();
  async function loadSharedEvents() {
    if (!eventFeedSharingEnabled()) return;
    const links = await supabase.from("post_event_shares").select("post_id, event_id").in("post_id", posts.map(post => post.id));
    if (links.error) throw new Error("Could not load shared events");
    const relationships = links.data as Tables<"post_event_shares">[] | null;
    if (relationships?.length) {
      const ids = [...new Set(relationships.flatMap(link => link.event_id ? [link.event_id] : []))];
      const events = ids.length ? await supabase.from("course_events").select("id, title, location, online_url, starts_at, ends_at, price_text" + (eventCoversEnabled() ? ", cover_path" : "")).in("id", ids).eq("type", "sector_event").eq("status", "published") : { data: [], error: null };
      if (events.error) throw new Error("Could not load shared events");
      const previews = new Map(((events.data ?? []) as Pick<AcademyItem,"id"|"title"|"location"|"online_url"|"starts_at"|"ends_at"|"price_text"|"cover_path">[]).map(event => [event.id, sharedEventPreview(event)]));
      for (const link of relationships) sharedEvents.set(link.post_id, previews.get(link.event_id ?? "") ?? null);
    }
  }

  async function loadReposts() {
    if (!includeReposts) return;
    const links = await supabase.from("post_reposts").select("post_id, original_post_id").in("post_id", posts.map((post) => post.id));
    // Compatibility while migration0036 is pending; other failures remain visible.
    if (links.error && !["PGRST205", "42P01"].includes(links.error.code)) throw new Error(links.error.message);
    const relationships = links.data as Tables<"post_reposts">[] | null;
    if (relationships?.length) {
      const ids = relationships.flatMap((link) => link.original_post_id ? [link.original_post_id] : []);
      const originals = ids.length ? await supabase.from("posts").select(feedVideoColumns("id, author_profile_id, body, image_url, image_urls, status, tags, created_at, updated_at")).in("id", ids).eq("status", "published") : { data: [], error: null };
      if (originals.error) throw new Error(originals.error.message);
      const hydrated = await hydrateFeedPosts(supabase, originals.data ?? [], currentUserId, false);
      for (const link of relationships) reposts.set(link.post_id, hydrated.find((item) => item.post.id === link.original_post_id) ?? null);
    }
  }
  async function loadPostDetails() {
    const postIds = posts.map((post) => post.id);
    const authorIds = Array.from(new Set(posts.map((post) => post.author_profile_id)));
  
    const [likesResult, commentsResult, commentCountsResult, savedResult, companiesResult, providersResult] = await Promise.all([
      supabase.from("likes").select("post_id, profile_id").in("post_id", postIds),
      getCommentPreviewRows(supabase, postIds),
      getCommentCountRows(supabase, postIds),
      currentUserId
        ? supabase
            .from("saved_items")
            .select("post_id")
            .eq("profile_id", currentUserId)
            .eq("item_type", "post")
            .in("post_id", postIds)
        : Promise.resolve({ data: [], error: null }),
      supabase.from("companies").select("id, owner_profile_id, logo_url, name").in("owner_profile_id", authorIds),
      supabase.from("training_providers").select("id, owner_profile_id, logo_url, name").in("owner_profile_id", authorIds),
    ]);
  
    if (likesResult.error) throw new Error(likesResult.error.message);
    if (savedResult.error) throw new Error(savedResult.error.message);
  
    const comments = commentsResult;
    const profileIds = Array.from(
      new Set([...authorIds, ...comments.map((comment) => comment.author_profile_id)]),
    );
    const profilesResult = await supabase.from("profiles")
      .select("id, display_name, headline, avatar_url, profile_type")
      .in("id", profileIds);
    if (companiesResult.error) throw new Error(companiesResult.error.message);
    if (providersResult.error) throw new Error(providersResult.error.message);
    const companies = new Map(((companiesResult.data ?? []) as Pick<Tables<"companies">, "id" | "owner_profile_id" | "logo_url" | "name">[]).map((entity) => [entity.owner_profile_id, entity]));
    const providers = new Map(((providersResult.data ?? []) as Pick<Tables<"training_providers">, "id" | "owner_profile_id" | "logo_url" | "name">[]).map((entity) => [entity.owner_profile_id, entity]));
    if (profilesResult.error) throw new Error(profilesResult.error.message);
  
    const profiles = ((profilesResult.data ?? []) as ProfileRow[]).reduce<
      Record<string, ProfileRow>
    >((byId, profile) => {
      byId[profile.id] = profile;
      return byId;
    }, {});
    const likeCounts = countByPostId((likesResult.data ?? []) as LikeRow[]);
    const commentCounts = commentCountsResult.reduce<Record<string, number>>((counts, row) => {
      counts[row.post_id] = Number(row.comment_count);
      return counts;
    }, {});
    const commentsByPostId = groupCommentsByPostId(comments, profiles, currentUserId);
    const likedPostIds = new Set(
      ((likesResult.data ?? []) as LikeRow[])
        .filter((like) => like.profile_id === currentUserId)
        .map((like) => like.post_id),
    );
    const savedPostIds = new Set(
      ((savedResult.data ?? []) as SavedItemRow[])
        .map((item) => item.post_id)
        .filter((postId): postId is string => Boolean(postId)),
    );
    return { profiles, companies, providers, likeCounts, commentCounts, commentsByPostId, likedPostIds, savedPostIds };
  }
  // Repost hydration must not delay the independent author/comment reads.
  const [details] = await Promise.all([loadPostDetails(), loadSharedEvents(), loadReposts()]);
  const { profiles, companies, providers, likeCounts, commentCounts, commentsByPostId, likedPostIds, savedPostIds } = details;

  const renderedAt = Date.now();
  return posts.map((post) => ({
      author: (() => {
        const profile = profiles[post.author_profile_id];
        if (!profile) return null;
        const company = profile.profile_type === "company" ? companies.get(profile.id) : undefined;
        const provider = profile.profile_type === "training_provider" ? providers.get(profile.id) : undefined;
        return {
          ...profile,
          display_name: company?.name ?? provider?.name ?? profile.display_name,
          avatar_url: company?.logo_url ?? provider?.logo_url ?? profile.avatar_url,
          publicProfileHref: profile.profile_type === "professional"
            ? `/professionals/${profile.id}`
            : company ? `/companies/${company.id}`
            : provider ? `/training-providers/${provider.id}` : null,
        };
      })(),
      sharedEvent: sharedEvents.has(post.id) ? { event: sharedEvents.get(post.id) ?? null } : undefined,
      repost: reposts.has(post.id) ? { original: reposts.get(post.id) ?? null } : undefined,
      renderedAt,
      canManage: currentUserId === post.author_profile_id,
      canInteract: Boolean(currentUserId),
      canRepost: Boolean(currentUserId) && feedRepostsEnabled(),
      commentCount: commentCounts[post.id] ?? 0,
      comments: commentsByPostId[post.id] ?? [],
      isLiked: likedPostIds.has(post.id),
      isSaved: savedPostIds.has(post.id),
      likeCount: likeCounts[post.id] ?? 0,
      post,
    }));
}
