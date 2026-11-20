"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { FeedDialog } from "@/components/feed/feed-dialog";
import { Button } from "@/components/ui";

type Props = { eventId:string; viewerId:string; kind:"saved"|"interested"; title:string; focusId:string; itemLabel?:"event"|"course" };
export function EventActivityAction({eventId,viewerId,kind,title,focusId,itemLabel="event"}:Props) {
  const router=useRouter(),inFlight=useRef(false);
  const [open,setOpen]=useState(false),[pending,setPending]=useState(false),[error,setError]=useState<string|null>(null);
  const label=kind==="saved"?"Remove saved":"Withdraw interest";
  async function remove() {
    if(inFlight.current)return;
    inFlight.current=true;setPending(true);setError(null);
    try {
      const response=await fetch(`/api/academy/${eventId}/${kind==="saved"?"save":"interest"}`,{method:"DELETE",headers:{"X-Weldoo-Viewer":viewerId}});
      const payload=await response.json().catch(()=>null) as {saved?:unknown;interested?:unknown;message?:unknown}|null;
      if(!response.ok || payload?.[kind==="saved"?"saved":"interested"]!==false) {setError(typeof payload?.message === "string" ? payload.message : `Could not update this ${itemLabel}. Please try again.`);return;}
      setOpen(false);router.refresh();
      window.requestAnimationFrame(()=>document.getElementById(focusId)?.focus());
    } catch {setError(`Check your connection and try again. Your ${itemLabel} is still listed.`);}
    finally {inFlight.current=false;setPending(false);}
  }
  return <>
    <button aria-label={`${label}: ${title}`} title={kind==="saved"?"Remove from saved":"Withdraw interest"} className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-weldoo-muted transition hover:bg-red-50 hover:text-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-weldoo-indigo disabled:opacity-50" disabled={pending} onClick={()=>{setError(null);setOpen(true);}} type="button">
      <svg aria-hidden="true" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        {kind==="saved"?<><path d="M3 6h18M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6m4-6v6M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></>:<><circle cx="12" cy="12" r="9"/><path d="M8 12h8"/></>}
      </svg>
    </button>
    <FeedDialog busy={pending} open={open} onOpenChange={setOpen} title={kind==="saved"?`Remove this saved ${itemLabel}?`:"Withdraw your interest?"} description={kind==="saved"?`This removes the ${itemLabel} from your saved list. You can save it again while it is available.`:"This removes your interest in Weldoo. It does not cancel a registration you made elsewhere."} footer={<><Button disabled={pending} variant="ghost" onClick={()=>setOpen(false)}>Keep {itemLabel}</Button><Button disabled={pending} variant="danger" onClick={()=>void remove()}>{label}</Button></>}>
      <p className="text-sm font-semibold text-weldoo-ink [overflow-wrap:anywhere]">{title}</p>
      {error?<p className="mt-torch-12 text-sm text-red-700" role="alert">{error}</p>:null}
    </FeedDialog>
  </>;
}
