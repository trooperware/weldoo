"use client";
import { useRouter } from "next/navigation";
import { useId, useRef, useState, type FormEvent } from "react";
import { FeedDialog } from "@/components/feed/feed-dialog";
import { Button, Textarea } from "@/components/ui";

type Props={allowCancel?:boolean;courseEventId:string;initialInterested:boolean;itemLabel?:string;ownerLabel?:string;signedIn:boolean;viewerId?:string};
export function CourseInterestButton({allowCancel=false,courseEventId,initialInterested,itemLabel="course",ownerLabel="organizer",signedIn,viewerId}:Props){
  const router=useRouter(),formId=useId(),inFlight=useRef(false);
  const [interested,setInterested]=useState(initialInterested),[open,setOpen]=useState(false),[cancelOpen,setCancelOpen]=useState(false),[pending,setPending]=useState(false),[note,setNote]=useState(""),[error,setError]=useState<string|null>(null);
  const [serverInterested,setServerInterested]=useState(initialInterested);
  if(serverInterested!==initialInterested){setServerInterested(initialInterested);setInterested(initialInterested);}
  async function updateInterest(remove=false){
    if(!signedIn||inFlight.current)return;
    inFlight.current=true;setPending(true);setError(null);
    try{
      const response=await fetch(`/api/academy/${courseEventId}/interest`,{method:remove?"DELETE":"POST",headers:{"Content-Type":"application/json",...(viewerId?{"X-Weldoo-Viewer":viewerId}:{})},...(remove?{}:{body:JSON.stringify({note})})});
      const payload=await response.json().catch(()=>null) as {interested?:boolean;message?:string}|null;
      if(!response.ok||typeof payload?.interested!=="boolean"){setError(payload?.message??"Could not update your interest. Please try again.");return;}
      setInterested(payload.interested);setOpen(false);setCancelOpen(false);setNote("");router.refresh();
    }catch{setError("Could not update your interest. Check your connection and try again.");}
    finally{inFlight.current=false;setPending(false);}
  }
  function submit(event:FormEvent<HTMLFormElement>){event.preventDefault();void updateInterest();}
  const errorNotice=error?<div role="alert" className="mb-torch-12 rounded-lg bg-red-50 p-torch-12 text-sm leading-torch-1-4 text-red-700"><p>{error}</p><button className="min-h-11 font-semibold underline" onClick={()=>router.refresh()} type="button">Reload actions</button></div>:null;
  return <>
    <button data-premium={itemLabel==="event"?"event":"course"} aria-busy={pending} className={`inline-flex min-h-12 w-full items-center justify-center gap-torch-8 rounded-xl px-torch-20 text-size-body font-bold leading-torch-1-4 transition disabled:opacity-60 ${interested?'border-[1.5px] border-weldoo-indigo bg-weldoo-indigo/10 text-weldoo-indigo':'bg-torch-gradient-indigo text-white shadow-weldoo-md'}`} disabled={!signedIn||pending||interested&&!allowCancel} onClick={()=>{setError(null);if(interested)setCancelOpen(true);else setOpen(true);}} type="button">
      {pending?"Updating…":interested?"Interested":"Express interest"}
    </button>
    <FeedDialog busy={pending} description={`Send an optional note to the ${ownerLabel}. Expressing interest does not confirm registration, a place or payment.`} footer={<><Button disabled={pending} onClick={()=>setOpen(false)} variant="ghost">Cancel</Button><Button disabled={pending} form={formId} type="submit">Send interest</Button></>} onOpenChange={setOpen} open={open} title={`Express interest in this ${itemLabel}`}>
      <form id={formId} onSubmit={submit}>{errorNotice}<Textarea disabled={pending} id={`${formId}-note`} label="Note (optional)" maxLength={1000} name="note" onChange={event=>setNote(event.target.value)} placeholder="Explain why you are interested." rows={4} value={note}/><p className="mt-torch-8 text-xs text-weldoo-muted">{note.length}/1,000</p></form>
    </FeedDialog>
    <FeedDialog busy={pending} description="This removes your interest from the organizer’s list. It does not cancel any registration you made elsewhere." footer={<><Button disabled={pending} onClick={()=>setCancelOpen(false)} variant="ghost">Keep interest</Button><Button disabled={pending} onClick={()=>void updateInterest(true)} variant="danger">Withdraw interest</Button></>} onOpenChange={setCancelOpen} open={cancelOpen} title="Withdraw your interest?">{errorNotice??<p className="text-sm leading-torch-1-4 text-weldoo-slate">You can express interest again later while this {itemLabel} is available.</p>}</FeedDialog>
  </>;
}
