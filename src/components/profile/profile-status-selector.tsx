"use client";
import { useEffect, useId, useRef, useState } from "react";
import { createPortal, flushSync } from "react-dom";
import { useRouter } from "next/navigation";
import { profileStatusLabel, type ProfileCurrentStatus } from "@/lib/profile/status";

export function ProfileStatusSelector({ currentStatus, professional = false, isOwner, enabled = false }: { enabled?: boolean; currentStatus: ProfileCurrentStatus; professional?: boolean; isOwner: boolean }) {
  const router = useRouter(), id = useId();
  const [selection, setSelection] = useState({source:currentStatus,value:currentStatus});
  if (selection.source !== currentStatus) setSelection({source:currentStatus,value:currentStatus});
  const status = selection.source === currentStatus ? selection.value : currentStatus;
  const button = useRef<HTMLButtonElement>(null), panel = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false), [pending, setPending] = useState(false), [message, setMessage] = useState("");
  const [position, setPosition] = useState({ top: 0, left: 0 });
  useEffect(() => {
    if (!open) return;
    const dismiss = (event: PointerEvent) => { if (!panel.current?.contains(event.target as Node) && !button.current?.contains(event.target as Node)) setOpen(false); };
    const key = (event: KeyboardEvent) => { if (event.key === "Escape") { setOpen(false); button.current?.focus({preventScroll:true}); } };
    const reposition = () => { const rect = button.current?.getBoundingClientRect(); if (rect) setPosition({top:rect.bottom+4,left:Math.max(8,Math.min(rect.left,window.innerWidth-208))}); };
    reposition(); document.addEventListener("pointerdown",dismiss); document.addEventListener("keydown",key); window.addEventListener("resize",reposition); window.addEventListener("scroll",reposition,true);
    panel.current?.querySelector<HTMLButtonElement>("button")?.focus({preventScroll:true});
    return () => { document.removeEventListener("pointerdown",dismiss); document.removeEventListener("keydown",key); window.removeEventListener("resize",reposition); window.removeEventListener("scroll",reposition,true); };
  }, [open]);
  async function select(status: ProfileCurrentStatus) {
    if (pending) return;
    setPending(true); setMessage("");
    try {
      const response = await fetch("/api/profile/status", {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({status})});
      const result = await response.json();
      if (!response.ok || result.status !== "success") throw new Error(result.message || "Could not update your status. Please retry.");
      flushSync(() => { setSelection({source:currentStatus,value:status}); setOpen(false); setPending(false); }); button.current?.focus({preventScroll:true}); router.refresh();
    } catch(error) { setMessage(error instanceof Error ? error.message : "Could not confirm your status. Reload your profile before trying again."); }
    finally { setPending(false); }
  }
  const color = status === "open_to_work" ? "text-green-700" : status === "hiring" ? "text-weldoo-indigo" : "text-weldoo-slate";
  if (!isOwner) return status === "none" ? null : <span className={`rounded-full px-torch-8 py-torch-4 text-xs font-semibold ${color} ${currentStatus === "hiring" ? "bg-indigo-50" : "bg-green-50"}`}>{profileStatusLabel(status)}</span>;
  return <div className="relative">
    <button aria-controls={id} aria-expanded={open} aria-haspopup="menu" className={`inline-flex items-center gap-torch-6 rounded-full border-[1.5px] border-weldoo-border-light px-torch-14 py-torch-4 text-size-meta font-semibold ${color}`} disabled={pending || !enabled} title={enabled ? undefined : "Status editing is not available yet."} onClick={()=>setOpen(!open)} ref={button} type="button">{profileStatusLabel(status)}<svg aria-hidden="true" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="m6 9 6 6 6-6" /></svg></button>
    {open ? createPortal(<div aria-label="My current status" className="fixed z-torch-top min-w-[200px] overflow-hidden rounded-xl border border-weldoo-border-light bg-white shadow-xl" id={id} ref={panel} role="menu" style={position} onKeyDown={event=>{const buttons=Array.from(panel.current?.querySelectorAll<HTMLButtonElement>('button')??[]);const index=buttons.indexOf(document.activeElement as HTMLButtonElement);if(event.key==='ArrowDown'||event.key==='ArrowUp'){event.preventDefault();buttons[(index+(event.key==='ArrowDown'?1:buttons.length-1))%buttons.length]?.focus();}if(event.key==='Tab')setOpen(false);}}>
      {(["none",...(professional ? ["open_to_work"] : []),"hiring"] as ProfileCurrentStatus[]).map(option=><button aria-checked={status===option} className={`block w-full px-torch-16 py-torch-10 text-left text-size-ui font-medium hover:bg-indigo-50 focus:bg-indigo-50 focus:outline-none ${option==='open_to_work'?'text-green-700':option==='hiring'?'text-weldoo-indigo':'text-weldoo-slate'}`} disabled={pending} key={option} onClick={()=>void select(option)} role="menuitemradio" type="button">{option==='none'?'No status':profileStatusLabel(option)}</button>)}
    </div>,document.body) : null}
    {message ? <p className="mt-torch-8 max-w-xs text-xs text-red-700" role="alert">{message}</p> : null}
  </div>;
}
