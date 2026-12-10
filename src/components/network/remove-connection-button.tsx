"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { FeedDialog } from "@/components/feed/feed-dialog";
import { connectionRequest, ConnectionRequestError } from "@/lib/network/connection-request";

export function RemoveConnectionButton({ connectionId, name, compact = false }: { connectionId: string; name: string; compact?: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [refreshing, refresh] = useTransition();
  const [removed, setRemoved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inFlight = useRef(false);
  const busy = pending || refreshing;
  async function remove() {
    if (inFlight.current || busy) return;
    inFlight.current = true; setPending(true); setError(null);
    try {
      await connectionRequest(`/api/network/connections/${connectionId}`, "DELETE");
      setRemoved(true); setOpen(false); refresh(() => router.refresh());
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not remove this connection.");
      if (failure instanceof ConnectionRequestError && failure.status === 409) refresh(() => router.refresh());
    } finally { inFlight.current = false; setPending(false); }
  }
  return <>
    {removed ? <p className="text-xs text-weldoo-muted" role="status">Connection removed. <button className="min-h-11 underline" onClick={() => refresh(() => router.refresh())} type="button">Refresh</button></p> : <button data-premium="connect" aria-label={`Remove connection with ${name}`} title="Remove connection" className={compact ? "flex h-11 w-11 items-center justify-center rounded-full text-white transition hover:bg-black/20 focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-white" : "min-h-11 text-xs font-semibold text-weldoo-muted hover:text-red-700"} onClick={() => { setError(null); setOpen(true); }} type="button">{compact ? <svg aria-hidden="true" className="h-7 w-7 rounded-full bg-weldoo-ink/60 p-torch-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="9" cy="7" r="4" /><path d="M2 21v-2a6 6 0 0 1 12 0v2M16 11h6" /></svg> : "Remove connection"}</button>}
    <FeedDialog busy={busy} description={`Remove ${name} from your connections? You will no longer be able to send messages until you reconnect. Your conversation history will be kept.`} onOpenChange={setOpen} open={open} title="Remove connection" footer={<>
      <button className="min-h-11 rounded-full border border-weldoo-border-light px-torch-16 text-sm font-semibold" disabled={busy} onClick={() => setOpen(false)} type="button">Keep connection</button>
      <button className="min-h-11 rounded-full bg-red-600 px-torch-16 text-sm font-semibold text-white disabled:opacity-60" disabled={busy} onClick={() => void remove()} type="button">{pending ? "Removing…" : "Remove connection"}</button>
    </>}>
      {error ? <div className="text-sm text-red-600" role="alert"><p>{error}</p><button className="min-h-11 underline" disabled={busy} onClick={() => refresh(() => router.refresh())} type="button">Refresh status</button></div> : <p className="text-sm text-weldoo-muted">You can send a new connection request later.</p>}
    </FeedDialog>
  </>;
}
