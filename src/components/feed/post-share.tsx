"use client";
import { useMobile } from "@/components/ui/use-mobile";
import { ActionSheet } from "@/components/ui/action-sheet";

import { useEffect, useRef, useState } from "react";
import { PostSendContact } from "@/components/feed/post-send-contact";
import { createPortal } from "react-dom";

export function PostShare({ postId, canSend = false }: { postId: string; canSend?: boolean }) {
  const [sendOpen, setSendOpen] = useState(false);
  const mobile = useMobile();
  const [mobileOpen,setMobileOpen]=useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<{ top: number; left: number } | null>(null);
  const [message, setMessage] = useState("");
  const [manualLink, setManualLink] = useState("");

  useEffect(() => {
    if (!message || manualLink) return;
    const timer = window.setTimeout(() => setMessage(""), 3000);
    return () => window.clearTimeout(timer);
  }, [message, manualLink]);

  function close() {
    setPosition(null);
    trigger.current?.focus({ preventScroll: true });
  }

  useEffect(() => {
    if (!position) return;
    panel.current?.querySelector<HTMLButtonElement>("button")?.focus({ preventScroll: true });
    const outside = (event: PointerEvent) => {
      if (!panel.current?.contains(event.target as Node) && !trigger.current?.contains(event.target as Node)) setPosition(null);
    };
    const dismiss = () => setPosition(null);
    document.addEventListener("pointerdown", outside);
    window.addEventListener("resize", dismiss);
    window.addEventListener("scroll", dismiss, true);
    return () => {
      document.removeEventListener("pointerdown", outside);
      window.removeEventListener("resize", dismiss);
      window.removeEventListener("scroll", dismiss, true);
    };
  }, [position]);

  async function copyLink() {
    const url = new URL(`/posts/${postId}`, window.location.origin).href;
    try {
      await navigator.clipboard.writeText(url);
      setMessage("Link copied to clipboard");
      setManualLink("");
    } catch {
      setMessage("Could not copy automatically. Select and copy the link below.");
      setManualLink(url);
    }
    close();
  }

  return <>
    <button data-premium="post" aria-label="Share" aria-expanded={Boolean(position)||mobileOpen} aria-haspopup="true" className="inline-flex min-h-11 min-w-0 cursor-pointer items-center justify-center gap-torch-6 rounded-torch-input px-torch-6 py-torch-8 text-size-meta font-medium text-weldoo-ink torch-mobile:text-torch-slate transition hover:bg-weldoo-bg-strong hover:text-weldoo-indigo" onClick={() => {
      if (mobile) { setMobileOpen(true); return; }
      if (position) { close(); return; }
      const rect = trigger.current!.getBoundingClientRect();
      setMessage(""); setManualLink("");
      setPosition({ left: Math.max(8, Math.min(rect.right - 200, window.innerWidth - 208)), top: rect.bottom + (canSend ? 116 : 64) > window.innerHeight ? Math.max(8, rect.top - (canSend ? 108 : 56)) : rect.bottom + 4 });
    }} ref={trigger} type="button">
      <svg aria-hidden="true" className="h-[18px] w-[18px] torch-mobile:h-5 torch-mobile:w-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.59 13.51 6.83 3.98M15.41 6.51l-6.82 3.98"/></svg>
      <span className="hidden torch-desktop:inline">Share</span>
    </button>
    <ActionSheet title="Share" open={mobileOpen} onClose={()=>setMobileOpen(false)} actions={[
      {label:"Copy link",icon:<svg aria-hidden="true" className="shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>,onSelect:()=>void copyLink()},
      ...(canSend?[{label:"Send to contact",icon:<svg aria-hidden="true" className="shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><path d="m22 2-7 20-4-9-9-4 20-7ZM22 2 11 13"/></svg>,onSelect:()=>setSendOpen(true)}]:[]),
    ]}/>
    {position ? createPortal(<div aria-label="Share post" className="fixed z-torch-sticky w-[200px] overflow-hidden rounded-xl border border-weldoo-border-light bg-white shadow-torch-lg" onKeyDown={(event) => { if (event.key === "Escape") close(); if (event.key === "Tab") setPosition(null); }} ref={panel} style={position}>
      <button className="flex min-h-11 w-full cursor-pointer items-center gap-torch-10 px-torch-16 py-torch-12 text-left text-size-ui font-medium text-weldoo-ink hover:bg-weldoo-bg focus-visible:bg-weldoo-bg" onClick={() => void copyLink()} type="button">
        <svg aria-hidden="true" className="h-4 w-4 text-weldoo-indigo" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
        Copy link
      </button>
      {canSend ? <button className="flex min-h-11 w-full cursor-pointer items-center gap-torch-10 px-torch-16 py-torch-12 text-left text-size-ui font-medium hover:bg-weldoo-bg" onClick={() => { close(); setSendOpen(true); }} type="button"><span aria-hidden="true" className="text-weldoo-indigo">➤</span>Send to contact</button> : null}
    </div>, document.body) : null}
    {message ? createPortal(<div className={manualLink ? "torch-toast !rounded-torch-sm !bg-torch-danger-bg !text-torch-danger" : "torch-toast"} onKeyDown={(event) => { if (event.key === "Escape") { setMessage(""); setManualLink(""); } }}><p role={manualLink ? "alert" : "status"}>{message}</p>{manualLink ? <input aria-label="Post link" className="mt-torch-8 w-full rounded border bg-white p-torch-8 text-weldoo-ink" onFocus={(event) => event.target.select()} readOnly value={manualLink}/> : null}</div>, document.body) : null}
    {canSend && sendOpen ? <PostSendContact onSent={names => { setMessage(`Sent to ${names.join(", ")}`); setManualLink(""); }} onOpenChange={open => { setSendOpen(open); if (!open) trigger.current?.focus(); }} open={sendOpen} postId={postId}/> : null}
  </>;
}
