"use client";

import Link from "next/link";
import { ProfileMessageButton } from "@/components/messages/profile-message-button";
import { useEffect, useRef, useState } from "react";
import { FeedDialog } from "@/components/feed/feed-dialog";
import { PublicProfileImage } from "@/components/profile/public-profile-image";
import type { MutualConnectionsPage } from "@/lib/network/mutual-connections";

function MutualConnectionsContent({ profileId,onTotal }: { profileId: string;onTotal:(count:number)=>void }) {
  const [page, setPage] = useState(1),[attempt,setAttempt]=useState(0);
  const [result, setResult] = useState<MutualConnectionsPage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const root=useRef<HTMLDivElement>(null),sentinel=useRef<HTMLDivElement>(null);
  const loading=!result||result.page!==page;
  useEffect(() => {
    const controller = new AbortController();let active = true;
    async function load() {
      try {
        const response = await fetch('/api/network/mutual-connections?'+new URLSearchParams({ profileId, page: String(page) }), { signal: AbortSignal.any([controller.signal, AbortSignal.timeout(15000)]), cache: "no-store" });
        const payload = await response.json();
        if (!response.ok || payload.status !== "success" || payload.page!==page || !Number.isInteger(payload.totalCount) || payload.totalCount<0 || !Number.isInteger(payload.totalPages) || !Array.isArray(payload.members)) throw new Error("Could not load mutual connections. Please try again.");
        if(active){setResult(previous=>{const members=new Map((previous?.members??[]).map(member=>[member.profileId,member]));for(const member of payload.members)members.set(member.profileId,member);return {...payload,members:[...members.values()]};});onTotal(payload.totalCount);}
      }catch{if(active)setError("Could not load mutual connections. Please try again.");}
    }
    void load();return()=>{active=false;controller.abort();};
  },[profileId,page,attempt,onTotal]);
  useEffect(()=>{
    if(!root.current||!sentinel.current||loading||error||!result||result.page>=result.totalPages)return;
    const observer=new IntersectionObserver(entries=>{if(entries.some(entry=>entry.isIntersecting))setPage(result.page+1);},{root:root.current,rootMargin:'100px'});
    observer.observe(sentinel.current);return()=>observer.disconnect();
  },[loading,error,result]);
  return <div className="max-h-[460px] overflow-y-auto overscroll-contain" ref={root}>
    {result?.members.length?<ul>{result.members.map(member=><li className="flex min-w-0 items-center gap-torch-12 border-b border-[var(--torch-bg2)] px-torch-20 py-torch-14 last:border-0 hover:bg-[var(--torch-bg)]" key={member.profileId}>
      <div className="relative flex min-w-0 flex-1 items-center gap-torch-12">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-torch-gradient-ocean text-sm font-bold text-white"><PublicProfileImage width={96} height={96} sizes="48px" className="h-full w-full object-cover" fallback={member.name.trim().slice(0,1)} src={member.avatarUrl}/></span>
      <div className="min-w-0 flex-1"><p className="text-sm font-bold text-weldoo-ink [overflow-wrap:anywhere]">{member.href?<Link className="after:absolute after:inset-0 hover:underline" prefetch={false} href={member.href}>{member.name}</Link>:member.name}</p><p className="text-size-meta text-weldoo-muted [overflow-wrap:anywhere]">{[member.headline,member.company].filter(Boolean).join(" · ")}</p></div></div>
      <ProfileMessageButton canMessage recipientName={member.name} recipientProfileId={member.profileId}/>
    </li>)}</ul>:result&&!loading&&!error?<p className="px-torch-20 py-torch-40 text-center text-sm text-weldoo-muted">No mutual connections found.</p>:null}
    {error?<div className="p-torch-20" role="alert"><p className="text-sm text-weldoo-slate">{error}</p><button className="mt-torch-8 min-h-11 text-sm font-semibold text-weldoo-indigo" onClick={()=>{setError(null);setAttempt(value=>value+1);}} type="button">Try again</button></div>:null}
    {!error&&loading?<p className="px-torch-20 py-torch-16 text-center text-sm text-weldoo-muted" role="status">Loading mutual connections…</p>:null}
    {result&&result.page<result.totalPages?<div aria-hidden="true" className="h-px" ref={sentinel}/>:null}
  </div>;
}

export function MutualConnectionsButton({ count, profileId, name, muted = false }: { count?: number | null; profileId: string; name: string; muted?: boolean }) {
  const [open,setOpen]=useState(false),[loadedCount,setLoadedCount]=useState<number|null>(null);
  if(count===undefined)return null;
  const total=loadedCount??count;
  return <>
    <button aria-label={count===null?'View mutual connections with '+name:undefined} aria-haspopup="dialog" className={`inline-flex torch-mobile:min-h-11 max-w-full items-center justify-center [overflow-wrap:anywhere] ${muted ? "gap-[5px] text-[11px] text-weldoo-slate" : "gap-torch-4 text-size-caption font-semibold text-weldoo-indigo"}`} onClick={()=>{setLoadedCount(null);setOpen(true);}} type="button">
      <svg aria-hidden="true" className="h-3.5 w-3.5 shrink-0" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>
      {count===null?'View mutual connections':count+' mutual connection'+(count===1?'':'s')}
    </button>
    <FeedDialog bodyClassName="p-0" description={total===null?undefined:total+' connection'+(total===1?'':'s')+' in common'} onOpenChange={setOpen} open={open} size="medium" title="Mutual connections">
      {open?<MutualConnectionsContent key={profileId} onTotal={setLoadedCount} profileId={profileId}/>:null}
    </FeedDialog>
  </>;
}
