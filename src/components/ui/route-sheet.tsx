"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { FeedDialog } from "@/components/feed/feed-dialog";
import { Button } from "./button";

/** Intercepted routes retain the original list and its scroll underneath. Direct URLs remain pages. */
export function RouteSheet({ children, title, form = false, fullPage = false, className = "" }: { children: ReactNode; title: string; form?: boolean; fullPage?: boolean; className?: string }) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null), drag = useRef<number | null>(null);
  const [confirm, setConfirm] = useState(false);
  useEffect(() => {
    const node=dialog.current, origin=document.activeElement instanceof HTMLElement?document.activeElement:null;
    const overflow=document.body.style.overflow;
    document.body.style.overflow='hidden';node?.showModal();
    return()=>{node?.close();document.body.style.overflow=overflow;if(origin?.isConnected)origin.focus({preventScroll:true});};
  },[]);
  function close() { if(dialog.current?.querySelector('[data-save-pending=true],form[aria-busy=true]'))return; if (form && dialog.current?.querySelector('[data-dirty=true]')) setConfirm(true); else router.back(); }
  return <><dialog data-full-page={fullPage || undefined} aria-label={title} ref={dialog} className={`torch-route-sheet ${className}`} onCancel={event=>{event.preventDefault();close();}} onClick={event=>{const r=event.currentTarget.getBoundingClientRect();if(event.target===event.currentTarget&&(event.clientY<r.top||event.clientX<r.left||event.clientX>r.right))close();}}>
    <div className="torch-route-grip" onPointerDown={event=>{if(event.target instanceof Element&&event.target.closest('button'))return;drag.current=event.clientY;event.currentTarget.setPointerCapture(event.pointerId);}} onPointerUp={event=>{if(drag.current!==null&&event.clientY-drag.current>110)close();drag.current=null;}} onPointerCancel={()=>{drag.current=null;}}><span aria-hidden="true"/><button type="button" aria-label={`Close ${title.toLowerCase()}`} onClick={close}>×</button></div>
    <div className="torch-route-content">{children}</div>
  </dialog><FeedDialog open={confirm} onOpenChange={setConfirm} title="Leave without saving?" footer={<><Button variant="secondary" onClick={()=>setConfirm(false)}>Keep editing</Button><Button variant="danger" onClick={()=>{setConfirm(false);router.back();}}>Discard changes</Button></>}><p>Your changes have not been saved.</p></FeedDialog></>;
}
