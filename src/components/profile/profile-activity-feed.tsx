"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { FeedPostCard } from "@/components/feed/feed-post-card";
import { PublicProfileImage } from "@/components/profile/public-profile-image";
import { formatPostDate } from "@/lib/feed/post-date";
import { activityReactionLabel } from "@/lib/activity/reactions";
import { activitySnapshotVersion, mergeActivityItems } from "@/lib/activity/paging";
import type { ActivityFilter, ProfileActivityPage } from "@/lib/activity/queries";

export type ProfileActivityIdentity={name:string;avatarUrl:string|null;href:string;headline?:string|null};
export function ProfileActivityFeed({initial,filter,actor,viewer,isOwner}:{initial:ProfileActivityPage;filter:ActivityFilter;actor:ProfileActivityIdentity;viewer?:ProfileActivityIdentity;isOwner:boolean}){
 const version=activitySnapshotVersion(initial);
 const [snapshot,setSnapshot]=useState({version,data:initial}),[busy,setBusy]=useState(false);
 const [errorState,setError]=useState({version,message:''});
 if(snapshot.version!==version)setSnapshot({version,data:initial});
 const data=snapshot.version===version?snapshot.data:initial;
 const error=errorState.version===version?errorState.message:'';
 const sentinel=useRef<HTMLDivElement>(null),lock=useRef(false),alive=useRef(true);
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;}},[]);
 useEffect(()=>{
  const node=sentinel.current;if(!node||!data.hasNextPage||busy||error)return;
  const observer=new IntersectionObserver(entries=>{if(entries.some(entry=>entry.isIntersecting))void load();},{rootMargin:'300px'});
  observer.observe(node);return()=>observer.disconnect();
  async function load(){
   if(lock.current)return;lock.current=true;setBusy(true);
   try{
    const query=new URLSearchParams({targetId:initial.ownerId,filter,page:String(data.page+1)});
    const response=await fetch('/api/profile/activity?'+query,{cache:'no-store',signal:AbortSignal.timeout(15000)});
    const result=await response.json();
    if(!response.ok||result.status!=='success'||result.ownerId!==initial.ownerId||result.page!==data.page+1||!Array.isArray(result.items)||result.items.some((item:ProfileActivityPage['items'][number])=>!item?.id||!item?.feed?.post?.id)||typeof result.hasNextPage!=='boolean')throw new Error('Could not load more activity.');
    if(alive.current)setSnapshot(previous=>previous.version===version?{version,data:{...result,items:mergeActivityItems(previous.data.items,result.items)}}:previous);
   }catch{if(alive.current)setError({version,message:'Could not load more activity.'});}
   finally{lock.current=false;if(alive.current)setBusy(false);}
  }
 },[data.page,data.hasNextPage,busy,error,filter,initial.ownerId,version]);
 const groups=new Map<string,ProfileActivityPage['items']>();
 for(const item of data.items){const key=filter==='comments'?item.feed.post.id:item.id;groups.set(key,[...(groups.get(key)??[]),item]);}
 return <div className="min-w-0 space-y-torch-16">
  {[...groups].map(([key,items])=>{
   const item=items[0],context=filter==='comments'||filter==='reactions'?<div className="flex min-w-0 items-center gap-torch-8 border-b border-weldoo-border-light px-torch-16 pb-torch-12 pt-torch-10" data-activity-context><span aria-hidden="true" className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full bg-weldoo-indigo text-size-badge font-bold text-white"><PublicProfileImage width={96} height={96} sizes="48px" className="h-full w-full object-cover" src={actor.avatarUrl} fallback={actor.name.slice(0,1).toUpperCase()}/></span><p className="min-w-0 text-size-meta leading-torch-1-4 text-weldoo-slate [overflow-wrap:anywhere]"><Link className="font-bold text-weldoo-ink" href={actor.href}>{actor.name}</Link> {filter==='comments'?'commented on this':activityReactionLabel(item.reaction,isOwner)}</p></div>:undefined;
   const comments=items.filter(action=>action.comment).map(action=><div className="mx-torch-16 my-torch-12 bg-[var(--torch-bg)] px-torch-14 py-torch-12 text-size-ui leading-torch-1-6 text-weldoo-ink" data-activity-comment key={action.id}><p className="mb-torch-4 text-size-caption font-bold text-weldoo-indigo">{isOwner?'Your comment':'Comment'} · <time dateTime={action.createdAt}>{formatPostDate(action.createdAt,action.feed.renderedAt)}</time></p><p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{action.comment}</p></div>);
   return <FeedPostCard profileActivity activityLayout activityHeader={context} activityComments={comments} item={item.feed} key={key} viewerAvatarUrl={viewer?.avatarUrl} viewerDisplayName={viewer?.name} viewerHeadline={viewer?.headline} viewerInitial={viewer?.name.slice(0,1).toUpperCase()}/>;
  })}
  {!data.items.length?<p className="py-torch-40 text-center text-sm text-weldoo-muted">{filter==='posts'?'No posts yet.':filter==='comments'?'No comments yet.':filter==='reactions'?'No reactions yet.':'No saved posts yet.'}</p>:null}
  {error?<div role="alert"><p className="text-sm text-weldoo-muted">{error}</p><button className="min-h-11 text-sm font-semibold text-weldoo-indigo" onClick={()=>setError({version,message:''})} type="button">Try again</button></div>:null}
  {data.hasNextPage?<div className="py-torch-12 text-center text-xs text-weldoo-muted" ref={sentinel} role="status">{busy?'Loading activity…':''}</div>:null}
 </div>;
}
