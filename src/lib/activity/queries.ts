import { feedVideoColumns } from "@/lib/feed/video";
import { activityReactionTypesEnabled, savedActivityReaction } from "@/lib/activity/reactions";
import type { SupabaseClient } from "@supabase/supabase-js";
import { hydrateFeedPosts } from "@/lib/feed/queries";
import type { Database, Tables } from "@/types/database";

import { ACTIVITY_FILTERS, type ActivityFilter } from "@/lib/activity/selection";
export { ACTIVITY_FILTERS, activityHref, parseActivitySelection } from "@/lib/activity/selection";
export type { ActivityFilter } from "@/lib/activity/selection";
export const ACTIVITY_PAGE_SIZE = 10;
const columns = feedVideoColumns("id, author_profile_id, body, image_url, image_urls, status, tags, created_at, updated_at");
type Action = { reaction_emoji?: string; id: string; created_at: string; body?: string; posts: Tables<"posts"> };

// The viewer comes only from the session; URL values cannot choose an owner.
export async function getMyActivityPage(supabase: SupabaseClient<Database>, filter: ActivityFilter, page: number) {
  if (!ACTIVITY_FILTERS.includes(filter) || !Number.isSafeInteger(page) || page < 1 || page > 100000) throw new Error("Invalid activity selection.");
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError) throw new Error("Could not verify your session.");
  if (!user) return null;
  const { data: profile, error: profileError } = await supabase.from("profiles").select("id, status, onboarding_completed, profile_type").eq("id", user.id).maybeSingle();
  if (profileError) throw new Error("Could not verify your profile.");
  const account = profile as Pick<Tables<"profiles">, "status" | "onboarding_completed" | "profile_type"> | null;
  if (!account || account.status !== "active" || !account.onboarding_completed || !["professional", "company", "training_provider"].includes(account.profile_type)) return null;
  return readActivityPage(supabase,user.id,user.id,filter,page);
}

async function readActivityPage(supabase:SupabaseClient<Database>,ownerId:string,viewerId:string|undefined,filter:ActivityFilter,page:number) {
  const from = (page - 1) * ACTIVITY_PAGE_SIZE;
  let actions: Action[];
  const typedReactions=filter==="reactions"&&activityReactionTypesEnabled();
  if (filter === "posts") {
    const { data, error } = await supabase.from("posts").select(columns).eq("author_profile_id", ownerId).eq("status", "published")
      .order("created_at", { ascending: false }).order("id", { ascending: false }).range(from, from + ACTIVITY_PAGE_SIZE);
    if (error) throw new Error("Could not load your posts.");
    actions = ((data ?? []) as Tables<"posts">[]).map((post) => ({ id: post.id, created_at: post.created_at, posts: post }));
  } else {
    const table = filter === "comments" ? "comments" : filter === "reactions" ? "likes" : "saved_items";
    const reactionColumn=typedReactions?"reaction_emoji, ":"";
    let query = supabase.from(table).select(`id, created_at, ${reactionColumn}${filter === "comments" ? "body," : ""} posts!inner(${columns})`)
      .eq(filter === "comments" ? "author_profile_id" : "profile_id", ownerId).eq("posts.status", "published");
    if (filter === "comments") query = query.eq("status", "published");
    if (filter === "saved") query = query.eq("item_type", "post");
    const { data, error } = await query.order("created_at", { ascending: false }).order("id", { ascending: false }).range(from, from + ACTIVITY_PAGE_SIZE);
    if (error) throw new Error("Could not load your activity.");
    actions = (data ?? []) as unknown as Action[];
  }
  const visible = actions.slice(0, ACTIVITY_PAGE_SIZE);
  const posts = await hydrateFeedPosts(supabase, visible.map((action) => action.posts), viewerId);
  return { ownerId: ownerId, page, hasNextPage: actions.length > ACTIVITY_PAGE_SIZE, items: visible.map((action, index) => ({ id: action.id, createdAt: action.created_at, comment: action.body, ...(filter==="reactions"?{reaction:typedReactions?savedActivityReaction(action.reaction_emoji):"👍" as const}:{}), feed: posts[index] })) };
}

export class ProfileActivityAccessError extends Error {
  constructor(message:string,public status:number){super(message);}
}
export async function getProfileActivityPage(supabase:SupabaseClient<Database>,targetId:string,filter:ActivityFilter,page:number){
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(targetId)||!ACTIVITY_FILTERS.includes(filter)||!Number.isSafeInteger(page)||page<1||page>100000)throw new ProfileActivityAccessError("Invalid activity selection.",400);
 const {data:{user},error:authError}=await supabase.auth.getUser();
 if(authError)throw new ProfileActivityAccessError("Could not verify your session.",503);
 if(filter==='saved'&&user?.id!==targetId)throw new ProfileActivityAccessError("Saved posts are private.",403);
 if(user?.id===targetId)return getMyActivityPage(supabase,filter,page);
 const {data:profile,error}=await supabase.from('profiles').select('id, status, onboarding_completed, profile_type').eq('id',targetId).eq('status','active').eq('onboarding_completed',true).maybeSingle();
 if(error)throw new ProfileActivityAccessError("Could not load this profile.",503);
 const target=profile as Pick<Tables<'profiles'>,'profile_type'>|null;
 if(!target||!['professional','company','training_provider'].includes(target.profile_type))return null;
 return readActivityPage(supabase,targetId,user?.id,filter,page);
}
export async function getPublicActivityFilters(supabase:SupabaseClient<Database>,targetId:string):Promise<ActivityFilter[]>{
 const results=await Promise.all([
  supabase.from('comments').select('id, posts!inner(id)').eq('author_profile_id',targetId).eq('status','published').eq('posts.status','published').range(0,0),
  supabase.from('likes').select('id, posts!inner(id)').eq('profile_id',targetId).eq('posts.status','published').range(0,0),
 ]);
 if(results.some(result=>result.error))throw new Error('Could not load activity categories.');
 return ['posts',...(results[0].data?.length?['comments' as const]:[]),...(results[1].data?.length?['reactions' as const]:[])];
}
export type ProfileActivityPage = NonNullable<Awaited<ReturnType<typeof getProfileActivityPage>>>;
