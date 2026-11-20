"use client";
import {useRef,useState} from "react";
import {FeedDialog} from "@/components/feed/feed-dialog";
import {EventCreateForm} from "@/components/events/event-create-form";
import type {TrainingProviderCourseEvent,TrainingProviderForAcademy} from "@/lib/academy/provider-management";
type EditorData={item:TrainingProviderCourseEvent;provider:TrainingProviderForAcademy;viewerId:string;features:{metadataEnabled:boolean;platformEnabled:boolean;locationEnabled:boolean;programEnabled:boolean;agendaDetailsEnabled:boolean;speakerPhotosEnabled:boolean;contentEnabled:boolean;coversEnabled:boolean}};
export function EventEditButton({eventId,title,viewerId,returnHref,triggerLabel}:{eventId:string;title:string;viewerId:string;returnHref:string;triggerLabel?:string}){
 const [open,setOpen]=useState(false),[data,setData]=useState<EditorData|null>(null),[error,setError]=useState<string|null>(null),[loading,setLoading]=useState(false),[busy,setBusy]=useState(false),generation=useRef(0);
 async function load(){const id=++generation.current;setLoading(true);setError(null);setData(null);try{
  const response=await fetch(`/api/events/${eventId}/edit`,{cache:"no-store",headers:{"X-Weldoo-Viewer":viewerId},signal:AbortSignal.timeout(15000)});
  const result=await response.json().catch(()=>null);
  if(!response.ok||result?.status!=="success"||result?.viewerId!==viewerId||result?.item?.id!==eventId||result?.item?.type!=="sector_event"||!result?.provider?.id||!result?.features)throw new Error(result?.message||"Could not load this event. Please retry.");
  if(generation.current===id)setData(result as EditorData);
 }catch(e){if(generation.current===id)setError(e instanceof Error?e.message:"Could not load this event.");}finally{if(generation.current===id)setLoading(false);}}
 function close(){if(busy)return;generation.current++;setOpen(false);setData(null);setLoading(false);}
 return <><button aria-label={`Edit event: ${title}`} title="Edit event" type="button" className={triggerLabel?"text-left hover:text-weldoo-indigo focus-visible:outline-2 focus-visible:outline-weldoo-indigo after:absolute after:inset-0":"inline-flex h-11 w-11 items-center justify-center rounded-lg text-weldoo-muted hover:bg-weldoo-indigo/5 hover:text-weldoo-indigo focus-visible:outline-2 focus-visible:outline-weldoo-indigo"} onClick={()=>{setOpen(true);void load();}}>{triggerLabel??<svg aria-hidden="true" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7M18 2l4 4-12 12-5 1 1-5Z"/></svg>}</button>
 <FeedDialog open={open} onOpenChange={value=>{if(!value)close();}} title="Edit event" size="wide" busy={busy} bodyClassName="p-0">
 {loading?<p role="status" className="p-torch-20 text-sm">Loading event…</p>:error?<div className="p-torch-20"><p role="alert">{error}</p><button type="button" className="min-h-11 font-semibold text-weldoo-indigo" onClick={()=>void load()}>Try again</button></div>:data?<EventCreateForm {...data.features} provider={data.provider} viewerId={viewerId} editItem={data.item} returnHref={returnHref} returnLabel="Back to Events" onBusyChange={setBusy} onCancel={close} onSaved={()=>{generation.current++;setOpen(false);setData(null);setBusy(false);}}/>:null}
 </FeedDialog></>;
}
