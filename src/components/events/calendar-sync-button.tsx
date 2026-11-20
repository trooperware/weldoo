"use client";
import { useRef,useState } from "react";
import { FeedDialog } from "@/components/feed/feed-dialog";
export function CalendarSyncButton(){
 const [open,setOpen]=useState(false),[pending,setPending]=useState(false),[error,setError]=useState<string|null>(null);
 const request=useRef<AbortController|null>(null),lock=useRef(false);
 function close(value:boolean){if(!value)request.current?.abort();setOpen(value);}
 async function download(){
  if(lock.current)return;lock.current=true;setPending(true);setError(null);
  const controller=new AbortController();request.current=controller;
  try{
   const response=await fetch('/api/events/calendar',{cache:'no-store',signal:AbortSignal.any([controller.signal,AbortSignal.timeout(30000)])});
   if(!response.ok||!response.headers.get('content-type')?.startsWith('text/calendar'))throw Error('Could not download calendar. Please try again.');
   const blob=await response.blob(),url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download='weldoo-events.ics';document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);setOpen(false);
  }catch{if(!controller.signal.aborted)setError('Could not download calendar. Please try again.');}
  finally{lock.current=false;setPending(false);}
 }

 const options=[{title:'Google Calendar',description:'Open Google Calendar',href:'https://calendar.google.com',icon:'G',color:'#4285f4'},{title:'Outlook Calendar',description:'Open Outlook Calendar',href:'https://outlook.live.com/calendar',icon:'Out',color:'#0078d4'},{title:'Apple Calendar / iCal',description:'Download published, dated events as an .ics file',href:'/api/events/calendar',icon:'iCal',color:'var(--torch-slate)'}];
 return <><button className="inline-flex min-h-11 items-center gap-torch-6 rounded-torch-sm border-[1.5px] border-weldoo-border bg-white px-torch-12 text-xs font-semibold text-weldoo-slate hover:border-weldoo-indigo hover:text-weldoo-indigo" onClick={()=>{setError(null);setOpen(true);}} type="button"><svg aria-hidden="true" className="h-[13px] w-[13px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M21.5 2v6h-6M2.5 12a10 10 0 0 1 16.35-5.85L21.5 8M2.5 22v-6h6M21.5 12A10 10 0 0 1 5.15 17.85L2.5 16"/></svg>Sync calendar</button>
 <FeedDialog open={open} onOpenChange={close} title="Sync calendar" size="medium"><p className="mb-torch-20 text-size-ui leading-torch-1-6 text-weldoo-slate">Choose a calendar app, or download a file to import your Weldoo events.</p>{error?<p className="mb-torch-12 text-sm text-red-600" role="alert">{error}</p>:null}<div className="flex flex-col gap-torch-10">{options.map(option=>{
 const content=<><span aria-hidden="true" className="flex h-7 w-7 shrink-0 items-center justify-center rounded text-size-badge font-extrabold text-white" style={{backgroundColor:option.color}}>{option.icon}</span><span className="min-w-0 flex-1"><span className="block text-sm font-bold text-weldoo-ink">{option.title}</span><span className="mt-torch-2 block text-xs text-weldoo-muted">{pending&&option.icon==='iCal'?'Downloading…':option.description}</span></span><span aria-hidden="true" className="text-xl text-weldoo-muted">›</span></>;
 const style="flex w-full min-w-0 items-center gap-torch-14 rounded-xl border-[1.5px] border-weldoo-border-light px-torch-16 py-torch-14 text-left hover:border-weldoo-indigo hover:bg-[var(--torch-bg)] disabled:opacity-50";
 return option.href.startsWith('https:')?<a className={style} key={option.title} href={option.href} onClick={()=>close(false)} target="_blank" rel="noopener noreferrer">{content}</a>:<button aria-busy={pending} className={style} disabled={pending} key={option.title} onClick={()=>void download()} type="button">{content}</button>;
 })}</div></FeedDialog></>;
}
