import Link from "next/link";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { ACTIVITY_FILTERS, getProfileActivityPage, getPublicActivityFilters, type ActivityFilter, type ProfileActivityPage } from "@/lib/activity/queries";
import { profileTabHref, type ProfileTabSelection } from "@/lib/profile/tabs";
import { ProfileActivityFeed, type ProfileActivityIdentity } from "@/components/profile/profile-activity-feed";
export async function ProfileActivityContent({supabase,targetId,baseHref,selection,isOwner,actor,viewer}:{supabase:SupabaseClient<Database>;targetId:string;baseHref:string;selection:ProfileTabSelection;isOwner:boolean;actor:ProfileActivityIdentity;viewer?:ProfileActivityIdentity}){
 let filters:ActivityFilter[]=[]; let result:ProfileActivityPage|null=null; let unsupported=false;
 const activity=selection.activity??{filter:'posts',page:1,invalid:false};
 try{
  if(activity.invalid)throw new Error('Review your activity selection.');
  filters=isOwner?[...ACTIVITY_FILTERS]:await getPublicActivityFilters(supabase,targetId);
  if(!filters.includes(activity.filter)){unsupported=true;throw new Error('This activity category is unavailable.');}
  result=await getProfileActivityPage(supabase,targetId,activity.filter,activity.page);
  if(!result)throw new Error('Profile activity is unavailable.');

 }catch{return <div className="rounded-xl border border-weldoo-border-light bg-white p-torch-20" role="alert"><p className="text-sm text-weldoo-muted">Could not load this activity selection.</p><Link className="mt-torch-8 inline-flex min-h-11 items-center text-sm font-semibold text-weldoo-indigo" href={profileTabHref(baseHref,activity.invalid||unsupported?{tab:'activity',pages:{}}:selection)} prefetch={false}>Try again</Link></div>;}

  const labels={posts:'Posts',comments:'Comments',reactions:'Reactions',saved:'Saved'};
  return <section aria-label="Profile activity" className={"mt-torch-16 torch-wide:mt-torch-14 "+(filters.length>1?'grid min-w-0 grid-cols-1 gap-torch-20 torch-wide:grid-cols-[160px_minmax(0,1fr)]':'min-w-0')}>
   {filters.length>1?<nav aria-label="Activity categories" className="flex flex-wrap gap-torch-4 rounded-torch-cta border border-weldoo-border-light bg-white p-torch-10 shadow-weldoo-sm torch-wide:sticky torch-wide:top-20 torch-wide:block torch-wide:self-start">{filters.map(filter=><Link aria-current={activity.filter===filter?'page':undefined} className={"block rounded-torch-input px-torch-14 py-torch-10 text-size-ui leading-torch-1-2 torch-wide:mb-torch-2 "+(activity.filter===filter?"bg-weldoo-indigo/10 font-bold text-weldoo-indigo":"font-medium text-weldoo-slate hover:bg-weldoo-bg")} href={profileTabHref(baseHref,{tab:'activity',pages:{},activity:{filter,page:1,invalid:false}})} key={filter} prefetch={false} scroll={false}>{labels[filter]}</Link>)}</nav>:null}
   <ProfileActivityFeed initial={result} filter={activity.filter} actor={actor} viewer={viewer} isOwner={isOwner} key={targetId+':'+activity.filter+':'+activity.page}/>
  </section>;
}
