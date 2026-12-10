"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";

import { connectionRequest, ConnectionRequestError } from "@/lib/network/connection-request";

type NetworkInvitationActionsProps = { connectionId: string; density?: "page" | "summary"; mode: "received" | "sent"; inviter?: string; totalCount?: number; canAccept?: boolean };

export function NetworkInvitationActions({ connectionId, density = "summary", mode, inviter, totalCount, canAccept = true }: NetworkInvitationActionsProps) {
  const router = useRouter();
  const [refreshing, startRefresh] = useTransition();
  const [pendingAction, setPendingAction] = useState<string | null>(null);
  const [completed, setCompleted] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const inFlight = useRef(false);
  const busy = Boolean(pendingAction) || refreshing;
  const refresh = () => startRefresh(() => router.refresh());
  async function updateInvitation(action: "accept" | "cancel" | "reject") {
    if (inFlight.current || busy || completed) return;
    inFlight.current = true; setPendingAction(action); setMessage(null);
    try {
      await connectionRequest(`/api/network/connections/${connectionId}`, "PATCH", { action });
      setCompleted(action === "accept" ? "Accepted" : action === "reject" ? "Ignored" : "Withdrawn");
      refresh();
    } catch (failure) {
      setMessage(failure instanceof Error ? failure.message : "Could not update invitation.");
      if (failure instanceof ConnectionRequestError && [404, 409].includes(failure.status)) refresh();
    } finally { inFlight.current = false; setPendingAction(null); }
  }
  const outline = `inline-flex min-h-11 torch-wide:min-h-0 items-center justify-center rounded-full border-[1.5px] px-[18px] torch-wide:py-torch-6 text-[14px] leading-torch-1-2 font-semibold transition disabled:opacity-60 ${density === "page" ? "torch-wide:px-torch-20" : ""}`;
  return <div className="flex max-w-full flex-col items-end gap-torch-8">
    {completed ? <div className="text-right text-xs font-semibold text-weldoo-indigo" role="status">{completed}</div> : mode === "sent" ? <button className={`${outline} border-weldoo-border text-weldoo-muted hover:border-red-300 hover:text-red-600`} disabled={busy} data-premium="connect" onClick={() => void updateInvitation("cancel")} type="button">{pendingAction === "cancel" ? "Withdrawing…" : "Withdraw"}</button> : <div className="flex items-center gap-torch-8">
      <button aria-label="Ignore" aria-busy={pendingAction === "reject"} className="min-h-11 torch-wide:min-h-0 rounded-full px-torch-10 torch-wide:py-torch-6 text-[14px] leading-torch-1-2 font-semibold text-weldoo-slate hover:bg-weldoo-bg-strong hover:text-weldoo-ink disabled:opacity-60 torch-mobile:flex torch-mobile:h-10 torch-mobile:w-10 torch-mobile:min-h-10 torch-mobile:items-center torch-mobile:justify-center torch-mobile:rounded-full torch-mobile:border torch-mobile:border-weldoo-border-light" disabled={busy} onClick={() => void updateInvitation("reject")} type="button"><span className="torch-mobile:sr-only">{pendingAction === "reject" ? "Ignoring…" : "Ignore"}</span><svg aria-hidden="true" className="hidden h-[18px] w-[18px] torch-mobile:block" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="m6 6 12 12M18 6 6 18"/></svg></button>
      {canAccept ? <button data-premium="accept" data-inviter={inviter} data-pending={totalCount} aria-label="Accept" aria-busy={pendingAction === "accept"} className={`${outline} border-weldoo-indigo text-weldoo-indigo hover:bg-weldoo-indigo hover:text-white torch-mobile:h-10 torch-mobile:w-10 torch-mobile:min-h-10 torch-mobile:bg-weldoo-indigo torch-mobile:px-0 torch-mobile:text-white`} disabled={busy} onClick={() => void updateInvitation("accept")} type="button"><span className="torch-mobile:sr-only">{pendingAction === "accept" ? "Accepting…" : "Accept"}</span><svg aria-hidden="true" className="hidden h-[18px] w-[18px] torch-mobile:block" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4"><path d="m5 12 4 4L19 6"/></svg></button> : null}
    </div>}
    {message ? <div className="max-w-[260px] text-right text-xs text-red-600" role="alert"><p>{message}</p></div> : null}
  </div>;
}
