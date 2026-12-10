"use client";

import Link from "next/link";
import { PostVideo } from "@/components/feed/post-video";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { FeedDialog } from "@/components/feed/feed-dialog";
import { Avatar, Button, FormError } from "@/components/ui";

export type RepostOriginal = { id: string; author: string; headline?: string | null; avatar?: string | null; body: string; image?: string | null; videoPath?: string | null };

export function RepostPreview({ original }: { original: RepostOriginal | null }) {
  if (!original) return <div className="mt-torch-8 rounded-xl border border-weldoo-border-light bg-weldoo-bg p-torch-12 text-sm text-weldoo-muted">Original post unavailable.</div>;
  return <><Link prefetch={false} className="mt-torch-8 block min-w-0 rounded-xl border border-weldoo-border-light bg-[var(--torch-bg)] p-torch-14 hover:border-weldoo-indigo" href={`/posts/${original.id}`}>
    <div className="mb-torch-8 flex min-w-0 items-center gap-torch-8"><Avatar className="h-8 w-8 shrink-0 text-xs" initials={original.author.slice(0, 1)} src={original.avatar}/><div className="min-w-0"><p className="text-size-ui font-bold [overflow-wrap:anywhere]">{original.author}</p><p className="text-xs text-weldoo-muted [overflow-wrap:anywhere]">{original.headline}</p></div></div>
    <p className="whitespace-pre-wrap text-size-ui leading-torch-1-4 [overflow-wrap:anywhere]">{original.body.slice(0, 280)}{original.body.length > 280 ? "…" : ""}</p>
    {/* Use the same remote image delivery as the original post. */}
    {/* eslint-disable-next-line @next/next/no-img-element */}
    {original.image ? <img alt="Photo in original post" className="mt-torch-8 max-h-[180px] w-full rounded-lg object-cover" src={original.image}/> : null}
  </Link>{original.videoPath ? <div className="overflow-hidden rounded-b-lg"><PostVideo path={original.videoPath}/></div> : null}</>;
}

export function PostRepost({ original, viewer, enabled = false }: { enabled?: boolean; original: RepostOriginal; viewer?: { name?: string | null; avatar?: string | null } }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [thoughts, setThoughts] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [success, setSuccess] = useState(false);
  const lock = useRef(false);
  useEffect(() => { if (!success) return; const timer = window.setTimeout(() => setSuccess(false), 3000); return () => window.clearTimeout(timer); }, [success]);
  async function submit() {
    if (lock.current) return;
    lock.current = true; setPending(true); setError("");
    try {
      const response = await fetch(`/api/feed/posts/${original.id}/repost`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ thoughts }) });
      const result = await response.json() as { status?: string; message?: string };
      if (!response.ok || result.status !== "success") { setError(result.message ?? "Could not repost. Please try again."); return; }
      setOpen(false); setThoughts(""); setSuccess(true); router.refresh();
    } catch { setError("Could not repost. Please try again."); }
    finally { lock.current = false; setPending(false); }
  }
  return <>
    <button disabled={!enabled} title={enabled ? undefined : "Repost is not available yet."} data-premium="post" aria-label="Repost" className="inline-flex min-h-11 min-w-0 cursor-pointer items-center justify-center gap-torch-4 rounded-torch-input px-torch-4 text-size-meta font-medium torch-mobile:text-torch-slate hover:bg-weldoo-bg-strong hover:text-weldoo-indigo" onClick={() => { setOpen(true); setError(""); setSuccess(false); }} type="button"><svg aria-hidden="true" className="h-[18px] w-[18px] torch-mobile:h-5 torch-mobile:w-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><path d="m17 1 4 4-4 4M3 11V9a4 4 0 0 1 4-4h14M7 23l-4-4 4-4m14-2v2a4 4 0 0 1-4 4H3"/></svg><span className="hidden torch-wide:inline">Repost</span></button>
    {success ? <span className="torch-toast" role="status">Reposted successfully</span> : null}
    <FeedDialog busy={pending} footer={<><Button disabled={pending} onClick={() => setOpen(false)} variant="ghost">Cancel</Button><Button disabled={pending || thoughts.trim().length > 5000} onClick={() => void submit()}>{pending ? "Reposting…" : "Repost"}</Button></>} onOpenChange={setOpen} open={open} title="Repost">
      <label className="sr-only" htmlFor={`repost-thoughts-${original.id}`}>Add your thoughts (optional)</label>
      <div className="flex items-start gap-torch-10"><Avatar className="h-10 w-10 shrink-0" initials={viewer?.name?.slice(0, 1) ?? "W"} src={viewer?.avatar}/><textarea className="torch-field torch-textarea torch-textarea-composer" id={`repost-thoughts-${original.id}`} maxLength={5000} onChange={(event) => setThoughts(event.target.value)} placeholder="Add your thoughts… (optional)" value={thoughts}/></div>
      <RepostPreview original={original}/><FormError>{error}</FormError>
    </FeedDialog>
  </>;
}
