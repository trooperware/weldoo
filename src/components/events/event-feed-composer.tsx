"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { FeedDialog } from "@/components/feed/feed-dialog";
import { Avatar, Button, FormError } from "@/components/ui";
import { EventFeedPreview } from "@/components/events/event-feed-preview";
import type { SharedEventPreview } from "@/lib/events/feed-sharing";
export function EventFeedComposer({event,viewer,onClose,onShared}:{event:SharedEventPreview;viewer:{id:string;name:string;avatar:string|null};onClose:()=>void;onShared:()=>void}) {
  const router=useRouter(),requestId=useRef(crypto.randomUUID()),lock=useRef(false);
  const [thoughts,setThoughts]=useState(''),[pending,setPending]=useState(false),[attempted,setAttempted]=useState(false),[error,setError]=useState('');
  async function share(){
    if(lock.current)return;lock.current=true;setPending(true);setAttempted(true);setError('');
    try{
      const response=await fetch(`/api/events/${event.id}/feed`,{method:'POST',headers:{'Content-Type':'application/json','X-Weldoo-Viewer':viewer.id},body:JSON.stringify({requestId:requestId.current,thoughts})});
      const result=await response.json();
      if(!response.ok||result.status!=='success'||result.postId!==requestId.current){setError(result.message??'Could not confirm this share. Retry the same request.');return;}
      onShared();onClose();router.refresh();
    }catch{setError('Could not confirm this share. Retry the same request.');}
    finally{lock.current=false;setPending(false);}
  }
  return <FeedDialog busy={pending} onOpenChange={open=>{if(!open)onClose();}} open title="Share event to feed" footer={<><Button disabled={pending} onClick={onClose} variant="ghost">Cancel</Button><Button disabled={pending||thoughts.trim().length>5000} onClick={()=>void share()}>{pending?'Sharing…':'Share'}</Button></>}>
    <div className="flex items-start gap-torch-10"><Avatar className="h-10 w-10 shrink-0" initials={viewer.name.slice(0,1)} src={viewer.avatar}/><label className="sr-only" htmlFor={`event-thoughts-${event.id}`}>Add your thoughts (optional)</label><textarea autoFocus className="min-h-24 min-w-0 flex-1 resize-y rounded-lg p-torch-8 text-sm torch-mobile:text-base outline-none" disabled={pending||attempted} id={`event-thoughts-${event.id}`} maxLength={5000} onChange={e=>setThoughts(e.target.value)} placeholder="Add your thoughts… (optional)" value={thoughts}/></div>
    <EventFeedPreview event={event} linked={false}/><FormError>{error}</FormError>
  </FeedDialog>;
}
