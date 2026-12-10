"use client";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

type CourseSaveButtonProps = {courseEventId:string;initialSaved:boolean;itemLabel?:string;signedIn:boolean;viewerId?:string;savedLabel?:string;compactMobile?:boolean};
export function CourseSaveButton({courseEventId,initialSaved,itemLabel="course",signedIn,viewerId,savedLabel="Saved",compactMobile=false}:CourseSaveButtonProps) {
  const router=useRouter();
  const [saved,setSaved]=useState(initialSaved),[pending,setPending]=useState(false),[error,setError]=useState<string|null>(null);
  const inFlight=useRef(false);
  const [serverSaved,setServerSaved]=useState(initialSaved);
  if(serverSaved!==initialSaved){setServerSaved(initialSaved);setSaved(initialSaved);}
  async function toggleSave(){
    if(!signedIn||inFlight.current)return;
    inFlight.current=true;setPending(true);setError(null);
    try {
      const response=await fetch(`/api/academy/${courseEventId}/save`,{method:saved?"DELETE":"POST",headers:viewerId?{"X-Weldoo-Viewer":viewerId}:undefined});
      const payload=await response.json().catch(()=>null) as {saved?:boolean;message?:string}|null;
      if(!response.ok || typeof payload?.saved!=="boolean") {setError(payload?.message??"Could not update your saved item. Please try again.");return;}
      setSaved(payload.saved);router.refresh();
    }catch{setError("Could not update your saved item. Check your connection and try again.");}
    finally{inFlight.current=false;setPending(false);}
  }
  return <div className={compactMobile ? "torch-compact-save space-y-torch-8" : "space-y-torch-8"}>
    <button data-premium={itemLabel==="event"?"event":"course"} aria-label={pending?"Saving…":saved?savedLabel:"Save "+itemLabel} aria-busy={pending} aria-pressed={saved} className={`inline-flex min-h-11 w-full items-center justify-center gap-torch-8 rounded-torch-md border-[1.5px] border-weldoo-indigo px-torch-20 text-[14.3px] font-semibold text-weldoo-indigo transition disabled:opacity-60 ${saved?'bg-weldoo-indigo/10':'bg-transparent hover:bg-weldoo-indigo/5'}`} disabled={!signedIn||pending} onClick={toggleSave} type="button">
      <svg aria-hidden="true" className="h-4 w-4 shrink-0" fill={saved?'currentColor':'none'} viewBox="0 0 24 24"><path d="M19 21 12 17l-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16Z" stroke="currentColor" strokeLinejoin="round" strokeWidth="2"/></svg>
      <span className={compactMobile?"torch-mobile:sr-only":undefined}>{pending?"Saving…":saved?savedLabel:"Save "+itemLabel}</span>
    </button>
    {error?<div role="alert" className="rounded-lg bg-red-50 p-torch-12 text-xs leading-torch-1-4 text-red-700"><p>{error}</p><button className="min-h-11 font-semibold underline" onClick={()=>router.refresh()} type="button">Reload actions</button></div>:null}
  </div>;
}
