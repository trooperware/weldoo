"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useRouter } from "next/navigation";

export function JobMobileDetail({children,returnHref}:{children:ReactNode;returnHref:string}) {
  const ref=useRef<HTMLDialogElement>(null);
  const router=useRouter();
  const drag=useRef<number|null>(null);
  const close=()=>router.push(returnHref,{scroll:false});
  useEffect(()=>{
    const query=window.matchMedia("(max-width: 760px)");
    const dialog=ref.current;
    const previous=document.activeElement instanceof HTMLElement?document.activeElement:null;
    const overflow=document.body.style.overflow;
    function sync(){if(query.matches){dialog?.showModal();document.body.style.overflow="hidden";}else{dialog?.close();document.body.style.overflow=overflow;}}
    sync();query.addEventListener("change",sync);
    return ()=>{query.removeEventListener("change",sync);dialog?.close();document.body.style.overflow=overflow;previous?.focus({preventScroll:true});};
  },[]);
  return <dialog ref={ref} aria-label="Job details" onClick={event=>{if(event.target===event.currentTarget)close();}} onCancel={event=>{event.preventDefault();close();}} className="torch-route-sheet torch-job-sheet">
    <div className="torch-route-grip" onPointerDown={event=>{if(event.target instanceof Element&&event.target.closest('button'))return;drag.current=event.clientY;event.currentTarget.setPointerCapture(event.pointerId);}} onPointerUp={event=>{if(drag.current!==null&&event.clientY-drag.current>110)close();drag.current=null;}} onPointerCancel={()=>{drag.current=null;}}><span aria-hidden="true"/><button type="button" aria-label="Close job details" onClick={close}>×</button></div>
    <div className="torch-route-content">{children}</div>
  </dialog>;
}
