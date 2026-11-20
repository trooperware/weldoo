"use client";
import { useRef, useState, type ChangeEvent } from "react";
import { EVENT_SPEAKER_PHOTO_MAX_BYTES, EVENT_SPEAKER_PHOTO_PATH, EVENT_SPEAKER_PHOTO_TYPES, eventSpeakerPhotoHref } from "@/lib/events/speaker-photos";
export function EventSpeakerPhotoField({path,initials,index,viewerId,disabled,onChange,onBlocked,uploadUrl="/api/events/speaker-photos"}:{uploadUrl?:string;path?:string;initials:string;index:number;viewerId:string;disabled:boolean;onChange:(path:string)=>void;onBlocked:(blocked:boolean)=>void}){
 const input=useRef<HTMLInputElement>(null),busy=useRef(false);
 const [pending,setPending]=useState(false),[error,setError]=useState<string|null>(null),[failed,setFailed]=useState<string|null>(null);
 async function upload(event:ChangeEvent<HTMLInputElement>){
  const file=event.target.files?.[0];event.target.value="";if(!file||busy.current||disabled)return;
  onBlocked(true);setError(null);
  if(!EVENT_SPEAKER_PHOTO_TYPES.includes(file.type)||!file.size||file.size>EVENT_SPEAKER_PHOTO_MAX_BYTES){setError("Choose a JPG, PNG or WebP image of 3 MB or less.");return;}
  busy.current=true;setPending(true);
  try{
   const body=new FormData();body.set("photo",file);
   const response=await fetch(uploadUrl,{method:"POST",body,signal:AbortSignal.timeout(15000),headers:{"X-Weldoo-Viewer":viewerId}});
   const result=await response.json().catch(()=>null) as {status?:string;path?:string;message?:string}|null;
   if(!response.ok||result?.status!=="success"||typeof result.path!=="string"||!EVENT_SPEAKER_PHOTO_PATH.test(result.path)||!result.path.startsWith(`${viewerId}/`))throw new Error(result?.message||"Could not upload the photo. Retry.");
   onChange(result.path);setFailed(null);onBlocked(false);
  }catch(e){setError(e instanceof Error?e.message:"Could not upload the photo. Retry.");}
  finally{busy.current=false;setPending(false);}
 }
 const src=eventSpeakerPhotoHref(path);
 return <div className="w-12 shrink-0 text-center"><input ref={input} hidden type="file" accept="image/jpeg,image/png,image/webp" aria-label={`Speaker ${index} photo file`} disabled={disabled||pending} onChange={upload}/><button type="button" disabled={disabled||pending} aria-label={`Upload speaker ${index} photo`} title={disabled?"Speaker photos are not available yet.":"Upload photo"} className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-full bg-[var(--torch-borderl)] text-sm font-bold text-weldoo-indigo disabled:opacity-60" onClick={()=>input.current?.click()}>
 {src&&failed!==src?/* eslint-disable-next-line @next/next/no-img-element -- Private authenticated photo endpoint. */
 <img src={src} alt={`Speaker ${index}`} className="h-full w-full object-cover" onError={()=>setFailed(src)}/>:initials}</button><button type="button" className="min-h-8 text-size-badge text-weldoo-muted" disabled={disabled||pending} onClick={()=>input.current?.click()}>Photo</button>{pending?<span role="status" className="text-xs">Uploading…</span>:null}{error?<div className="w-40 text-left text-xs"><p role="alert">{error}</p><button type="button" className="min-h-11 font-semibold text-weldoo-indigo" onClick={()=>{setError(null);onBlocked(false);}}>{path?"Keep previous photo":"Continue without photo"}</button></div>:null}</div>;
}
