"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { EventsListing } from "@/components/events/events-listing";
import { EVENT_PAGE_SIZE, eventDiscoveryHref, type EventSelection } from "@/lib/events/filters";
import type { EventDiscoveryResult } from "@/lib/events/queries";

export function EventsFeed({ initialResult, selection }: { initialResult: EventDiscoveryResult; selection: EventSelection }) {
  const [data, setData] = useState(initialResult);
  const [failed, setFailed] = useState(false), [busy, setBusy] = useState(false);
  const sentinel = useRef<HTMLDivElement>(null), lock = useRef(false);
  const hasMore = data.page < 10000 && data.page * EVENT_PAGE_SIZE < data.totalCount;
  useEffect(() => {
    if (!hasMore || failed || !sentinel.current) return;
    let active = true;
    const controller = new AbortController();
    const observer = new IntersectionObserver(entries => { if (entries.some(entry => entry.isIntersecting)) void load(); }, { rootMargin: "300px" });
    observer.observe(sentinel.current);
    async function load() {
      if (lock.current) return;
      lock.current = true; setBusy(true);
      try {
        const response = await fetch("/api" + eventDiscoveryHref({ ...selection, page: data.page + 1 }), { cache: "no-store", signal: AbortSignal.any([controller.signal, AbortSignal.timeout(15000)]) });
        const result = await response.json() as EventDiscoveryResult & { status: string };
        if (!response.ok || result.status !== "success" || result.page !== data.page + 1 || !Number.isInteger(result.totalCount) || result.totalCount < 0 || !Array.isArray(result.items) || result.items.length > EVENT_PAGE_SIZE || result.items.some(item => !item?.id || typeof item.title !== "string")) throw Error("Invalid events response");
        if (active) setData(previous => ({ ...result, items: [...new Map([...previous.items, ...result.items].map(item => [item.id, item])).values()] }));
      } catch { if (active) setFailed(true); }
      finally { lock.current = false; if (active) setBusy(false); }
    }
    return () => { active = false; controller.abort(); observer.disconnect(); };
  }, [hasMore, failed, data.page, selection]);
  return <>
    {selection.page > 1 && !data.items.length ? <section className="rounded-xl bg-white p-torch-20"><h2 className="font-bold text-weldoo-ink">This page has no events</h2><Link className="inline-flex min-h-11 items-center text-sm font-semibold text-weldoo-indigo" href={eventDiscoveryHref({ ...selection, page: 1 })}>Go to first page</Link></section> : <EventsListing items={data.items} returnHref={eventDiscoveryHref(selection)} />}
    {failed ? <div className="px-torch-16" role="alert"><p className="text-sm text-weldoo-muted">Could not load more events.</p><button className="min-h-11 text-sm font-semibold text-weldoo-indigo" onClick={() => setFailed(false)} type="button">Try again</button></div> : null}
    {hasMore ? <div className="py-torch-12 text-center text-sm text-weldoo-muted" ref={sentinel} role="status">{busy ? "Loading events…" : ""}</div> : null}
  </>;
}
