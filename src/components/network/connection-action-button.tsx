"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";

import { FeedDialog } from "@/components/feed/feed-dialog";
import { PublicProfileImage } from "@/components/profile/public-profile-image";
import { connectionRequest, ConnectionRequestError } from "@/lib/network/connection-request";
import type { NetworkDirectoryItem } from "@/lib/network/queries";

type ConnectionActionButtonProps = {
  item: Pick<NetworkDirectoryItem, "canConnect" | "connectionId" | "connectionStatus" | "targetProfileId">;
  recipientAvatarUrl?: string | null;
  recipientInitials?: string;
  recipientName?: string;
  recipientRole?: string | null;
  size?: "card" | "profile";
};
type RequestState = { source: string; connectionId: string | null; status: NetworkDirectoryItem["connectionStatus"] };

export function ConnectionActionButton({ item, recipientAvatarUrl, recipientInitials, recipientName = "this profile", recipientRole, size = "card" }: ConnectionActionButtonProps) {
  const router = useRouter();
  const [refreshing, startRefresh] = useTransition();
  const [modalOpen, setModalOpen] = useState(false);
  const [requestMessage, setRequestMessage] = useState("");
  const [pendingAction, setPendingAction] = useState<string | null>(null);
  const inFlight = useRef(false);
  const [message, setMessage] = useState<string | null>(null);
  const [optimistic, setOptimistic] = useState<RequestState | null>(null);
  const source = `${item.targetProfileId}:${item.connectionId}:${item.connectionStatus}`;
  // A server refresh can change this card without remounting it. Discard an
  // optimistic state tied to older props, instead of retaining a stale Pending.
  const state = optimistic?.source === source ? optimistic : { connectionId: item.connectionId, status: item.connectionStatus };
  const busy = Boolean(pendingAction) || refreshing;
  const base = size === "profile"
    ? "inline-flex min-h-11 items-center justify-center gap-torch-6 rounded-full px-torch-16 text-size-ui font-semibold transition disabled:opacity-60"
    : "mt-torch-12 inline-flex h-9 torch-mobile:h-11 w-full items-center justify-center gap-torch-6 rounded-full px-torch-8 text-size-ui leading-torch-1-4 tracking-[-0.01em] font-semibold transition disabled:opacity-60";
  const outline = `${base} border-[1.5px] border-weldoo-border-light bg-white text-weldoo-slate ${size === "card" ? "torch-mobile:border-weldoo-indigo torch-mobile:text-sm torch-mobile:font-bold torch-mobile:text-weldoo-indigo" : ""} hover:border-weldoo-indigo hover:text-weldoo-indigo hover:bg-weldoo-indigo/[0.04] hover:shadow-torch-ring`;
  const refresh = () => startRefresh(() => router.refresh());

  async function perform(action: "send" | "accept" | "cancel" | "reject") {
    if (inFlight.current || busy) return;
    if (action !== "send" && !state.connectionId) { refresh(); return; }
    if (action === "send" && requestMessage.trim().length > 300) { setMessage("Connection note is too long."); return; }
    inFlight.current = true;
    setPendingAction(action); setMessage(null);
    try {
      const result = await connectionRequest(action === "send" ? "/api/network/connections" : `/api/network/connections/${state.connectionId}`, action === "send" ? "POST" : "PATCH", action === "send" ? { recipientProfileId: item.targetProfileId, message: requestMessage.trim() || undefined } : { action });
      setOptimistic({ source, connectionId: action === "send" ? result.connectionId! : action === "accept" ? state.connectionId : null, status: action === "send" ? "pending_sent" : action === "accept" ? "accepted" : "none" });
      setModalOpen(false); setRequestMessage(""); refresh();
    } catch (failure) {
      setMessage(failure instanceof Error ? failure.message : "Could not update this request. Try again.");
      if (failure instanceof ConnectionRequestError && [404, 409].includes(failure.status)) { setOptimistic(null); refresh(); }
    } finally { inFlight.current = false; setPendingAction(null); }
  }

  if (!item.canConnect) return null;
  const error = message ? <p className="mt-torch-8 text-size-caption font-medium text-red-600" role="alert">{message}</p> : null;
  if (state.status === "accepted") return <><button className={`${base} border-[1.5px] border-weldoo-indigo bg-weldoo-indigo/[0.06] text-weldoo-indigo`} disabled type="button"><span aria-hidden="true">✓</span> Connected</button>{error}</>;
  if (state.status === "pending_sent") return <><button aria-label="Pending invitation. Cancel invitation" className={`${base} group border-[1.5px] border-weldoo-border-light bg-weldoo-muted/10 text-weldoo-muted hover:border-red-200 hover:bg-red-50 hover:text-red-700`} disabled={busy} onClick={() => void perform("cancel")} type="button">
    {pendingAction === "cancel" ? "Cancelling…" : <><span className="group-hover:hidden"><span aria-hidden="true">◷ </span>Pending</span><span className="hidden group-hover:inline">Cancel</span></>}
  </button>{error}</>;
  if (state.status === "pending_received") return <><div className={`flex items-center gap-torch-8 ${size === "card" ? "mt-torch-12 w-full" : ""}`}>
    <button className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-md px-torch-8 text-size-ui font-semibold text-weldoo-muted hover:text-weldoo-ink disabled:opacity-60" disabled={busy} onClick={() => void perform("reject")} type="button">{pendingAction === "reject" ? "Ignoring…" : "Ignore"}</button>
    <button className="inline-flex min-h-11 min-w-0 flex-1 items-center justify-center rounded-full border-[1.5px] border-weldoo-indigo px-torch-16 text-size-ui font-semibold text-weldoo-indigo hover:bg-weldoo-indigo hover:text-white disabled:opacity-60" disabled={busy} onClick={() => void perform("accept")} type="button">{pendingAction === "accept" ? "Accepting…" : "Accept"}</button>
  </div>{error}</>;
  return <>
    <button aria-haspopup="dialog" aria-label="Connect" className={size === "profile" ? `${base} bg-torch-gradient-indigo text-white shadow-weldoo-sm` : `${outline} torch-mobile:w-11 torch-mobile:h-11 torch-mobile:p-0`} disabled={busy} onClick={() => { setMessage(null); setModalOpen(true); }} type="button"><span aria-hidden="true">＋</span><span className={size === "card" ? "hidden torch-wide:inline" : undefined}>Connect</span></button>
    {!modalOpen ? error : null}
    <FeedDialog size="compact" bodyClassName="px-torch-24 py-0" header={<div className="flex items-center gap-torch-14"><span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-torch-gradient-ocean font-bold text-white"><PublicProfileImage width={96} height={96} sizes="48px" className="h-full w-full object-cover" fallback={recipientInitials || recipientName.trim().slice(0, 1) || "W"} src={recipientAvatarUrl} /></span><div className="min-w-0"><p className="text-size-lead font-bold [overflow-wrap:anywhere]">{recipientName}</p><p className="text-xs text-weldoo-muted [overflow-wrap:anywhere]">{recipientRole ?? "Weldoo member"}</p></div></div>} busy={busy} onOpenChange={setModalOpen} open={modalOpen} title="Connect" footer={<>
      <button className="torch-button torch-button-secondary torch-button-md" disabled={busy} onClick={() => setModalOpen(false)} type="button">Cancel</button>
      <button className="torch-button torch-button-primary torch-button-md" disabled={busy} onClick={() => void perform("send")} type="button">{pendingAction === "send" ? "Sending…" : "Send request"}</button>
    </>}>

      <label className="torch-field-label mb-torch-8" htmlFor={`connection-message-${item.targetProfileId}`}>Add a note to your request</label>
      <textarea className="min-h-[100px] w-full resize-none rounded-torch-input border border-weldoo-border-light bg-weldoo-bg px-torch-14 py-torch-12 text-size-ui torch-mobile:text-base leading-torch-1-6 outline-none focus:border-weldoo-indigo" disabled={busy} id={`connection-message-${item.targetProfileId}`} maxLength={300} onChange={(event) => setRequestMessage(event.target.value)} placeholder={`Hi ${recipientName.trim().split(/\s+/)[0]}, I'd love to connect and share insights on the welding industry...`} value={requestMessage} />
      <p className="mt-torch-6 text-size-badge text-weldoo-muted">Optional · Max 300 characters</p>
      {error}
    </FeedDialog>
  </>;
}
