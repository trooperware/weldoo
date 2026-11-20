import type { FeedPost } from '@/components/feed/feed-post-card';
import type { Tables } from '@/types/database';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { feedVideoColumns } from './video';
import { feedRepostsEnabled } from './reposts';
import { eventFeedSharingEnabled, sharedEventPreview } from '@/lib/events/feed-sharing';
import { eventCoversEnabled } from '@/lib/events/covers';

type Post = Tables<'posts'>;
type Profile = Pick<Tables<'profiles'>, 'id'|'display_name'|'headline'|'avatar_url'|'profile_type'>;
type Organisation = { id: string; logo_url: string|null; name: string };
type One<T> = T | T[] | null;
type Author = Profile & { company: One<Organisation>; school: One<Organisation> };
type Comment = Tables<'comments'> & { author: Profile|null };
type Event = Parameters<typeof sharedEventPreview>[0] & { status: string; type: string };
type Row = Post & {
  author: Author|null;
  likes: {profile_id: string}[];
  saved: {profile_id: string}[];
  recentComments: Comment[];
  commentTotals: {count: number}[];
  shared?: One<{ event: One<Event> }>;
  repost?: One<{ original: Row|null }>;
};
const one = <T,>(value: One<T> | undefined): T|null => Array.isArray(value) ? value[0] ?? null : value ?? null;

/** One RLS-protected statement; limits are per embedded relation, not global. */
export async function readFeedPage(page: number, pageSize: number, viewerId?: string|null) {
  const client = await createSupabaseServerClient();
  const columns = feedVideoColumns('id, author_profile_id, body, image_url, image_urls, status, tags, created_at, updated_at');
  const profile = 'id, display_name, headline, avatar_url, profile_type';
  const author = `author:profiles!posts_author_profile_id_fkey(${profile}, company:companies!companies_owner_profile_id_fkey(id, logo_url, name), school:training_providers!training_providers_owner_profile_id_fkey(id, logo_url, name))`;
  const comments = `recentComments:comments!comments_post_id_fkey(id, post_id, author_profile_id, body, status, created_at, updated_at, author:profiles!comments_author_profile_id_fkey(${profile})), commentTotals:comments!comments_post_id_fkey(count)`;
  const event = eventFeedSharingEnabled() ? `, shared:post_event_shares!post_event_shares_post_id_fkey(event:course_events!post_event_shares_event_id_fkey(id, title, location, online_url, starts_at, ends_at, price_text, status, type${eventCoversEnabled() ? ', cover_path' : ''}))` : '';
  const details = `${columns}, ${author}, ${comments}, likes:likes!likes_post_id_fkey(profile_id), saved:saved_items!saved_items_post_id_fkey(profile_id)${event}`;
  const select = `${details}, repost:post_reposts!post_reposts_post_id_fkey(original:posts!post_reposts_original_post_id_fkey(${details}))`;
  let query = client.from('posts').select(select).eq('status','published')
    .order('created_at',{ascending:false}).order('id',{ascending:false})
    .range((page-1)*pageSize, (page-1)*pageSize+pageSize);
  for (const prefix of ['', 'repost.original.']) {
    query = query.eq(`${prefix}recentComments.status`, 'published')
      .eq(`${prefix}commentTotals.status`, 'published')
      .eq(`${prefix}saved.item_type`, 'post')
      .eq(`${prefix}saved.profile_id`, viewerId ?? '00000000-0000-0000-0000-000000000000')
      .order('created_at',{referencedTable:`${prefix}recentComments`,ascending:false})
      .order('id',{referencedTable:`${prefix}recentComments`,ascending:false})
      .limit(4,{referencedTable:`${prefix}recentComments`});
  }
  const result = await query;
  if (result.error) throw Object.assign(new Error(result.error.message), { code: result.error.code });
  const rows = (result.data ?? []) as unknown as Row[];
  const renderedAt = Date.now();
  function present(row: Row, includeRepost: boolean): FeedPost {
    const {author, likes, saved, recentComments: comments, commentTotals, shared, repost, ...post} = row;
    const company = one(author?.company), school = one(author?.school);
    const organisation = author?.profile_type === 'company' ? company : author?.profile_type === 'training_provider' ? school : null;
    const link = one(repost), sharedLink = one(shared), sharedItem = one(sharedLink?.event);
    return {
      post: post as Post,
      author: author ? {
        id:author.id, headline:author.headline, profile_type:author.profile_type,
        display_name:organisation?.name ?? author.display_name,
        avatar_url:organisation?.logo_url ?? author.avatar_url,
        publicProfileHref:author.profile_type==='professional' ? `/professionals/${author.id}` : author.profile_type==='company' && company ? `/companies/${company.id}` : author.profile_type==='training_provider' && school ? `/training-providers/${school.id}` : null,
      } : null,
      comments: (comments ?? []).sort((a,b)=>Date.parse(a.created_at)-Date.parse(b.created_at)||a.id.localeCompare(b.id)).map(({author:commentAuthor,...comment})=>({
        comment:comment as Tables<'comments'>,
        author:commentAuthor ? {id:commentAuthor.id,display_name:commentAuthor.display_name,avatar_url:commentAuthor.avatar_url,headline:commentAuthor.headline} : null,
        canDelete:viewerId===comment.author_profile_id,
      })),
      commentCount:commentTotals?.[0]?.count ?? 0,
      likeCount:likes?.length ?? 0,
      isLiked:Boolean(viewerId && likes?.some(like=>like.profile_id===viewerId)),
      isSaved:Boolean(viewerId && saved?.some(item=>item.profile_id===viewerId)),
      canManage:viewerId===post.author_profile_id,
      canInteract:Boolean(viewerId),canRepost:Boolean(viewerId)&&feedRepostsEnabled(),renderedAt,
      sharedEvent:sharedLink ? {event:sharedItem?.status==='published' && sharedItem.type==='sector_event' ? sharedEventPreview(sharedItem) : null} : undefined,
      repost:includeRepost && link ? {original:link.original?.status==='published' ? present(link.original,false) : null} : undefined,
    };
  }
  return {page,hasNextPage:rows.length>pageSize,items:rows.slice(0,pageSize).map(row=>present(row,true))};
}
