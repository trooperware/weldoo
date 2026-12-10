"use client";
import { useMobile } from "@/components/ui/use-mobile";
import { ActionSheet } from "@/components/ui/action-sheet";

import { useEffect, useRef, useState } from "react";
import { EventSendContact } from "@/components/events/event-send-contact";
import { EventFeedComposer } from "@/components/events/event-feed-composer";
import type { SharedEventPreview } from "@/lib/events/feed-sharing";
import { createPortal } from "react-dom";

export function EventShareButton({ eventId, event, viewer, canShare = false, canSend=false, compactMobile=false, disabled=false }: { eventId: string; event?: SharedEventPreview; viewer?: { id: string; name: string; avatar: string | null }; canShare?: boolean; canSend?:boolean; compactMobile?:boolean; disabled?:boolean }) {
  const [feedOpen,setFeedOpen]=useState(false),[sendOpen,setSendOpen]=useState(false);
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
    const url = new URL(`/events/${encodeURIComponent(eventId)}`, window.location.origin).href;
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
    {sendOpen && viewer ? <EventSendContact eventId={eventId} viewerId={viewer.id} open onOpenChange={open=>{setSendOpen(open);if(!open)trigger.current?.focus();}} onSent={names=>{setMessage(`Sent to ${names.join(", ")}`);setManualLink("");}}/> : null}
    {feedOpen && event && viewer ? <EventFeedComposer event={event} viewer={viewer} onClose={()=>{setFeedOpen(false);trigger.current?.focus();}} onShared={()=>{setMessage("Shared to your feed");setManualLink("");}}/> : null}
    <button disabled={disabled} data-compact-mobile={compactMobile||undefined} data-premium="post" aria-label="Share event" aria-expanded={Boolean(position)||mobileOpen} aria-haspopup="true" className="inline-flex min-h-11 w-full items-center justify-center gap-torch-8 rounded-torch-md border-[1.5px] border-weldoo-indigo px-torch-20 text-[14.3px] font-semibold text-weldoo-indigo hover:bg-weldoo-indigo/5 disabled:opacity-60 disabled:cursor-not-allowed" onClick={() => {
      if (mobile) { setMobileOpen(true); return; }
      if (position) { close(); return; }
      const rect = trigger.current!.getBoundingClientRect();
      setMessage(""); setManualLink("");
      setPosition({ left: Math.max(8, Math.min(rect.right - 200, window.innerWidth - 208)), top: rect.bottom + 160 > window.innerHeight ? Math.max(8, rect.top - 152) : rect.bottom + 4 });
    }} ref={trigger} type="button">
      <svg aria-hidden="true" className="h-[18px] w-[18px] torch-mobile:h-5 torch-mobile:w-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.59 13.51 6.83 3.98M15.41 6.51l-6.82 3.98"/></svg>
      <span className={compactMobile?"torch-mobile:sr-only":undefined}>Share event</span>
    </button>
    <ActionSheet title="Share" open={mobileOpen} onClose={()=>setMobileOpen(false)} actions={[
      {label:"Copy link",onSelect:()=>void copyLink()},
      {label:"Share in feed",disabled:!canShare||!event||!viewer,onSelect:()=>setFeedOpen(true)},
      {label:"Send to contact",disabled:!canSend||!viewer,onSelect:()=>setSendOpen(true)},
    ]}/>
    {position ? createPortal(<div data-premium="post" aria-label="Share event options" className="fixed z-torch-sticky w-[200px] overflow-hidden rounded-xl border border-weldoo-border-light bg-white shadow-torch-lg" onKeyDown={(event) => { if (event.key === "Escape") close(); if (event.key === "Tab") setPosition(null); }} ref={panel} style={position}>
      <button className="flex min-h-11 w-full cursor-pointer items-center gap-torch-10 px-torch-16 py-torch-12 text-left text-size-ui font-medium text-weldoo-ink hover:bg-weldoo-bg focus-visible:bg-weldoo-bg" onClick={() => void copyLink()} type="button">
        <svg aria-hidden="true" className="h-4 w-4 text-weldoo-indigo" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
        Copy link
      </button>
      <button className="flex min-h-11 w-full items-center gap-torch-10 px-torch-16 py-torch-12 text-left text-size-ui font-medium text-weldoo-ink hover:bg-weldoo-bg disabled:opacity-60" disabled={!canShare || !event || !viewer} onClick={() => {close();setFeedOpen(true);}} title={canShare ? undefined : "Sharing events to the feed is not available yet."} type="button">Share in feed</button>
      <button className="flex min-h-11 w-full items-center gap-torch-10 px-torch-16 py-torch-12 text-left text-size-ui font-medium text-weldoo-ink hover:bg-weldoo-bg disabled:opacity-60" disabled={!canSend||!viewer} onClick={()=>{close();setSendOpen(true);}} title={canSend?undefined:"Sign in with an active member profile to send events."} type="button">Send to contact</button>
    </div>, document.body) : null}
    {message ? createPortal(<div className={manualLink ? "torch-toast !rounded-torch-sm !bg-torch-danger-bg !text-torch-danger" : "torch-toast"} onKeyDown={(event) => { if (event.key === "Escape") { setMessage(""); setManualLink(""); } }}><p role={manualLink ? "alert" : "status"}>{message}</p>{manualLink ? <input aria-label="Event link" className="mt-torch-8 w-full rounded border bg-white p-torch-8 text-weldoo-ink" onFocus={(event) => event.target.select()} readOnly value={manualLink}/> : null}</div>, document.body) : null}

  </>;
}
