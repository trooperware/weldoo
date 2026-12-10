"use client";
import { usePaginationIntent } from "@/lib/hooks/use-pagination-intent";
import { useEffect,useRef,useState } from "react";
import { NetworkInvitationsList } from "@/components/network/network-invitations";
import type { NetworkInvitationItem } from "@/lib/network/queries";
export function NetworkInvitationsFeed({invitations,mode,page,totalPages,totalCount}:{totalCount?:number;invitations:NetworkInvitationItem[];mode:'received'|'sent';page:number;totalPages:number}){
  const paginationReady = usePaginationIntent();
 const version=JSON.stringify([invitations,mode,page,totalPages]);
 const [snapshot,setSnapshot]=useState({version,items:invitations,page,totalPages}),[busy,setBusy]=useState(false),[failure,setFailure]=useState({version,error:false});
 if(snapshot.version!==version)setSnapshot({version,items:invitations,page,totalPages});
 const data=snapshot.version===version?snapshot:{version,items:invitations,page,totalPages};
 const failed=failure.version===version&&failure.error,sentinel=useRef<HTMLDivElement>(null),lock=useRef(false);
 useEffect(()=>{
  if(!paginationReady||!sentinel.current||failed||data.page>=data.totalPages)return;
  let active=true;const controller=new AbortController();
  const observer=new IntersectionObserver(entries=>{if(entries.some(entry=>entry.isIntersecting))void load();},{rootMargin:'300px'});observer.observe(sentinel.current);
  async function load(){
   if(lock.current)return;lock.current=true;setBusy(true);
   try{
    const response=await fetch('/api/network/invitations?'+new URLSearchParams({tab:mode,page:String(data.page+1)}),{cache:'no-store',signal:AbortSignal.any([controller.signal,AbortSignal.timeout(15000)])}),result=await response.json();
    if(!response.ok||result.status!=='success'||result.mode!==mode||result.page!==data.page+1||!Array.isArray(result.items)||result.items.some((item:NetworkInvitationItem)=>!item?.connectionId||!item?.profileId)||!Number.isInteger(result.totalPages))throw Error('Could not load invitations.');
    if(active)setSnapshot(previous=>previous.version!==version?previous:{version,page:result.page,totalPages:result.totalPages,items:[...new Map([...previous.items,...result.items].map(item=>[item.connectionId,item])).values()]});
   }catch{if(active)setFailure({version,error:true});}
   finally{lock.current=false;setBusy(false);}
  }
  return()=>{active=false;controller.abort();observer.disconnect();};
 },[paginationReady,failed,data.page,data.totalPages,mode,version]);
 return <><NetworkInvitationsList totalCount={totalCount} invitations={data.items} mode={mode}/>{failed?<div className="py-torch-12" role="alert"><p className="text-sm text-weldoo-muted">Could not load more invitations.</p><button className="min-h-11 text-sm font-semibold text-weldoo-indigo" onClick={()=>setFailure({version,error:false})} type="button">Try again</button></div>:null}{data.page<data.totalPages?<div className="py-torch-12 text-center text-xs text-weldoo-muted" ref={sentinel} role="status">{busy?'Loading invitations…':''}</div>:null}</>;
}
