"use client";
import { useEffect, useRef, useState } from "react";
import { FeedDialog } from "@/components/feed/feed-dialog";
import { type RepostOriginal } from "@/components/feed/post-repost";
import { Avatar, Button, FormError } from "@/components/ui";
import type { MessageRecipientSuggestion } from "@/lib/messages/queries";

type Recipient = MessageRecipientSuggestion;
type Delivery = { recipientId: string; state: "sent" | "not_sent" | "unconfirmed"; conversationId?: string };
export function PostSendContact({ postId, open, onOpenChange, onSent }: { postId: string; open: boolean; onOpenChange: (open: boolean) => void; onSent?: (names: string[]) => void }) {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [contacts, setContacts] = useState<Recipient[]>([]);
  const [more, setMore] = useState(false);
  const [selected, setSelected] = useState<Recipient[]>([]);
  const [post, setPost] = useState<RepostOriginal | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [postError, setPostError] = useState("");
  const [pending, setPending] = useState(false);
  const [deliveries, setDeliveries] = useState<Delivery[] | null>(null);
  const [uncertain, setUncertain] = useState(false);
  const lock = useRef(false);
  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    fetch(`/api/feed/posts/${postId}/share`, { signal: controller.signal, cache: "no-store" }).then(async response => {
      const data = await response.json();
      if (!response.ok) throw Error(data.message ?? "Could not load the post.");
      if (!controller.signal.aborted) setPost(data.post);
    }).catch(error => { if (!controller.signal.aborted) setPostError(error instanceof Error ? error.message : "Could not load the post."); });
    return () => controller.abort();
  }, [open, postId]);
  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      fetch(`/api/feed/posts/${postId}/share/contacts?q=${encodeURIComponent(query)}&page=${page}`, { signal: controller.signal, cache: "no-store" }).then(async response => {
        const data = await response.json();
        if (!response.ok) throw Error(data.message ?? "Could not load contacts.");
        if (!controller.signal.aborted) { setContacts(current => page === 1 ? data.members : [...current, ...data.members.filter((next: Recipient) => !current.some(item => item.id === next.id))]); setMore(data.hasMore); }
      }).catch(error => { if (!controller.signal.aborted) setError(error instanceof Error ? error.message : "Could not load contacts."); }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    }, 200);
    return () => { controller.abort(); window.clearTimeout(timer); };
  }, [open, query, page, postId]);
  async function send() {
    if (lock.current || !selected.length || !post || deliveries || uncertain) return;
    lock.current = true; setPending(true); setError("");
    try {
      const response = await fetch(`/api/feed/posts/${postId}/share`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ recipients: selected.map(item => item.id) }) });
      const data = await response.json();
      if (!response.ok) { setError(data.message ?? "Could not send. Check Messages before trying again."); return; }
      const results = data.results as Delivery[] | undefined;
      if (!Array.isArray(results) || results.length !== selected.length || new Set(results.map(item => item.recipientId)).size !== selected.length || results.some(item => !selected.some(contact => contact.id === item.recipientId) || !["sent", "not_sent", "unconfirmed"].includes(item.state))) throw new Error("Invalid delivery confirmation");
      setDeliveries(results);
      if (results.every(item => item.state === "sent")) {
        onSent?.(selected.map(item => item.display_name));
        onOpenChange(false);
      }
    } catch { setUncertain(true); setError("Delivery could not be confirmed. Check Messages before sending again."); }
    finally { setPending(false); lock.current = false; }
  }
  const finished = Boolean(deliveries) || uncertain;
  return <FeedDialog busy={pending} onOpenChange={onOpenChange} open={open} title="Send to contact" footer={<><Button disabled={pending} onClick={() => onOpenChange(false)} variant="ghost">Cancel</Button>{!finished ? <Button disabled={pending || !selected.length || !post || Boolean(postError)} onClick={() => void send()}>{pending ? "Sending…" : "Send"}</Button> : null}</>}>
    <FormError>{postError}</FormError>
    {!finished ? <>
      <label className="sr-only" htmlFor={`contact-search-${postId}`}>Search contacts</label>
      <input className="mb-torch-12 min-h-11 w-full rounded-lg border border-weldoo-border-light bg-weldoo-bg px-torch-12 text-sm" disabled={pending} id={`contact-search-${postId}`} maxLength={80} onChange={event => { setQuery(event.target.value); setPage(1); setContacts([]); setLoading(true); setError(""); }} placeholder="Search contacts…" value={query}/>
      <p className="sr-only" aria-live="polite">{selected.length} selected. Up to 8 contacts per send.</p>
      <div className="max-h-[300px] overflow-y-auto" onScroll={event => { const list = event.currentTarget; if (more && !loading && !pending && list.scrollHeight - list.scrollTop - list.clientHeight < 48) { setLoading(true); setError(""); setPage(current => current + 1); } }}>{contacts.map(item => { const checked = selected.some(contact => contact.id === item.id); return <label className="flex min-h-16 cursor-pointer items-center gap-torch-12 border-b border-weldoo-border-light py-torch-8" key={item.id}><input checked={checked} disabled={pending || (!checked && selected.length >= 8)} onChange={() => setSelected(current => checked ? current.filter(contact => contact.id !== item.id) : [...current, item])} type="checkbox"/><Avatar className="h-9 w-9 shrink-0" initials={item.display_name.slice(0, 1)} src={item.avatar_url}/><span className="min-w-0"><span className="block text-sm font-semibold [overflow-wrap:anywhere]">{item.display_name}</span><span className="block text-xs text-weldoo-muted [overflow-wrap:anywhere]">{item.headline}</span></span></label>; })}</div>
      {loading ? <p className="py-torch-12 text-sm" role="status">Loading contacts…</p> : !contacts.length && !error ? <p className="py-torch-12 text-sm">No matching contacts.</p> : null}

    </> : <div className="mt-torch-16 space-y-torch-8" role="status">{deliveries?.map(item => <p className="text-sm" key={item.recipientId}>{selected.find(contact => contact.id === item.recipientId)?.display_name}: {item.state === "sent" ? "Sent" : item.state === "not_sent" ? "Not sent" : "Delivery unconfirmed — check Messages"}</p>)}</div>}
    <FormError>{error}</FormError>
  </FeedDialog>;
}
