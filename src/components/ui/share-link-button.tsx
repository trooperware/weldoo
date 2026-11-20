"use client";

import { useId, useRef, useState } from "react";
import { FeedDialog } from "@/components/feed/feed-dialog";
import { Button } from "@/components/ui";

export function ShareLinkButton({ path, entity, compact = false }: { path: string; entity: "event" | "job" | "course"; compact?: boolean }) {
  const inputId = useId();
  const title = `Share ${entity}`;
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState("");
  const [status, setStatus] = useState("");
  const [copying, setCopying] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  async function copy() {
    if (copying) return;
    setCopying(true);
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(url);
      setStatus("Link copied to clipboard.");
    } catch {
      setStatus("Could not copy automatically. Select the link and copy it manually.");
      input.current?.focus(); input.current?.select();
    } finally { setCopying(false); }
  }
  return <>
    <Button aria-label={title} className={compact ? "h-11 w-11 shrink-0 rounded-full! px-0!" : "min-h-11 w-full"} variant="secondary" onClick={() => { setUrl(new URL(path, window.location.origin).href); setStatus(""); setOpen(true); }}>{compact ? <svg aria-hidden="true" className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 10.5 6.8-4M8.6 13.5l6.8 4"/></svg> : title}</Button>
    <FeedDialog open={open} onOpenChange={setOpen} title={title} description={`Copy a link to this ${entity}.`} footer={<Button disabled={copying} onClick={() => void copy()}>{copying ? "Copying…" : "Copy link"}</Button>}>
      <label className="block text-sm font-semibold text-weldoo-ink" htmlFor={inputId}>{entity.charAt(0).toUpperCase()+entity.slice(1)} link</label>
      <input className="mt-torch-8 min-h-11 w-full min-w-0 rounded-lg border border-weldoo-border bg-weldoo-bg px-torch-12 text-sm text-weldoo-slate focus-visible:outline-2 focus-visible:outline-weldoo-indigo" id={inputId} readOnly ref={input} value={url} onFocus={event => event.currentTarget.select()}/>
      <p aria-live="polite" className="mt-torch-12 text-sm text-weldoo-muted" role="status">{status}</p>
    </FeedDialog>
  </>;
}
