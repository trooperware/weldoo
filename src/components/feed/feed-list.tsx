"use client";
import { usePaginationIntent } from "@/lib/hooks/use-pagination-intent";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

import { FeedPostCard, type FeedPost } from "@/components/feed/feed-post-card";
import { Button, EmptyState, FormError } from "@/components/ui";

type FeedPageResponse = { hasNextPage: boolean; items: FeedPost[]; page: number };
type FeedListProps = {
  initialFeed: FeedPageResponse;
  initialError?: string;
  viewerAvatarUrl?: string | null;
  viewerDisplayName?: string | null;
  viewerHeadline?: string | null;
  viewerInitial: string;
};
type RequestKind = "next" | "refresh";
type FeedError = { kind: RequestKind; message: string };

function mergeUniquePosts(current: FeedPost[], next: FeedPost[]) {
  const seen = new Set(current.map((item) => item.post.id));
  return [...current, ...next.filter((item) => {
    if (seen.has(item.post.id)) return false;
    seen.add(item.post.id);
    return true;
  })];
}

async function fetchFeedPage(page: number, signal: AbortSignal): Promise<FeedPageResponse> {
  const response = await fetch(`/api/feed?page=${page}`, {
    cache: "no-store", headers: { Accept: "application/json" }, signal,
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok || payload?.status === "error") {
    throw new Error(payload?.message ?? "Could not load posts. Please try again.");
  }
  if (payload?.page !== page || typeof payload?.hasNextPage !== "boolean" || !Array.isArray(payload?.items) || payload.items.some((item: FeedPost) => !item?.post?.id)) {
    throw new Error("Could not load posts. Please try again.");
  }
  return payload;
}

export function FeedList({ initialFeed, initialError, viewerAvatarUrl, viewerDisplayName, viewerHeadline, viewerInitial }: FeedListProps) {
  const paginationReady = usePaginationIntent();
  const [feed, setFeed] = useState(initialFeed);
  const [requestKind, setRequestKind] = useState<RequestKind | null>(null);
  const [error, setError] = useState<FeedError | null>(initialError ? { kind: "refresh", message: initialError } : null);
  const [completedRequests, setCompletedRequests] = useState(0);
  const feedRef = useRef(feed);
  const appliedSnapshotRef = useRef({ feed: initialFeed, error: initialError });
  const requestRef = useRef<AbortController | null>(null);
  const mountedRef = useRef(true);
  const sectionRef = useRef<HTMLElement | null>(null);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const anchorsRef = useRef<Array<{ element: HTMLElement; top: number }>>([]);

  const commitFeed = useCallback((next: FeedPageResponse) => {
    // Measure at commit time, so scrolling during a request stays respected.
    anchorsRef.current = [...(sectionRef.current?.querySelectorAll<HTMLElement>("[data-feed-post-id]") ?? [])]
      .map((element) => ({ element, top: element.getBoundingClientRect().top }))
      .filter(({ element, top }) => element.getBoundingClientRect().bottom > 100 && top < window.innerHeight);
    feedRef.current = next;
    setFeed(next);
  }, []);

  useLayoutEffect(() => {
    const anchor = anchorsRef.current.find(({ element }) => element.isConnected);
    anchorsRef.current = [];
    if (anchor) window.scrollBy({ top: anchor.element.getBoundingClientRect().top - anchor.top, behavior: "instant" });
  }, [feed]);

  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; requestRef.current?.abort(); };
  }, []);

  const runRequest = useCallback(async (kind: RequestKind, snapshot?: FeedPageResponse, snapshotError?: string) => {
    if (requestRef.current || (kind === "next" && !feedRef.current.hasNextPage)) return;
    const controller = new AbortController();
    requestRef.current = controller;
    const current = feedRef.current;
    setRequestKind(kind);
    setError(null);
    try {
      if (snapshotError) throw new Error(snapshotError);
      if (kind === "next") {
        const next = await fetchFeedPage(current.page + 1, controller.signal);
        if (!controller.signal.aborted) commitFeed({ ...next, items: mergeUniquePosts(current.items, next.items) });
      } else {
        let next = snapshot ?? await fetchFeedPage(1, controller.signal);
        const currentIds = new Set(current.items.map((item) => item.post.id));
        // A new leading post shifts offsets; one extra page keeps the previous tail.
        const targetPage = current.page + (current.items.length > 0 && next.items.some((item) => !currentIds.has(item.post.id)) ? 1 : 0);
        while (next.hasNextPage && next.page < targetPage) {
          const page = await fetchFeedPage(next.page + 1, controller.signal);
          next = { ...page, items: mergeUniquePosts(next.items, page.items) };
        }
        if (!controller.signal.aborted) commitFeed(next);
      }
    } catch (failure) {
      if (!controller.signal.aborted && mountedRef.current) {
        setError({ kind, message: failure instanceof Error && failure.name !== "TypeError" ? failure.message : "Could not load posts. Please try again." });
      }
    } finally {
      if (mountedRef.current && requestRef.current === controller) {
        requestRef.current = null;
        setRequestKind(null);
        setCompletedRequests((count) => count + 1);
      }
    }
  }, [commitFeed]);

  useEffect(() => {
    if ((initialFeed === appliedSnapshotRef.current.feed && initialError === appliedSnapshotRef.current.error) || requestRef.current) return;
    // A refresh received during pagination waits for that request to finish.
    appliedSnapshotRef.current = { feed: initialFeed, error: initialError };
    void runRequest("refresh", initialFeed, initialError);
  }, [initialFeed, initialError, completedRequests, runRequest]);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!paginationReady || !sentinel || !feed.hasNextPage || error || requestKind) return;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) void runRequest("next");
    }, { rootMargin: "420px 0px" });
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [paginationReady, feed, error, requestKind, runRequest]);

  return (
    <section aria-busy={Boolean(requestKind)} aria-label="Feed posts" className="flex min-w-0 flex-col gap-torch-8 torch-mobile:gap-0" ref={sectionRef}>
      {feed.items.length === 0 && !error && !requestKind ? <EmptyState description="Posts will appear here once members start publishing." title="No posts yet" /> : null}
      {feed.items.map((item) => <FeedPostCard item={item} key={item.post.id} viewerAvatarUrl={viewerAvatarUrl} viewerDisplayName={viewerDisplayName} viewerHeadline={viewerHeadline} viewerInitial={viewerInitial} />)}
      <div aria-hidden="true" ref={sentinelRef} />
      <div aria-live="polite" aria-atomic="true" role="status">
        {requestKind ? (
          <div className="flex items-center justify-center gap-torch-8 py-torch-20 text-size-meta font-semibold text-weldoo-muted">
            <span aria-hidden="true" className="h-4 w-4 animate-spin rounded-full border-2 border-weldoo-indigo/20 border-t-weldoo-indigo motion-reduce:animate-none" />
            {requestKind === "next" ? "Loading more posts…" : "Updating posts…"}
          </div>
        ) : !feed.hasNextPage && feed.items.length > 0 && !error ? (
          <p className="pb-torch-16 pt-torch-32 text-center text-size-meta text-weldoo-muted">You&apos;re all caught up ✓</p>
        ) : null}
      </div>
      {error ? (
        <div className="rounded-weldoo-md border border-weldoo-border-light bg-white p-torch-16 shadow-weldoo-sm">
          <FormError>{error.message}</FormError>
          {feed.items.length > 0 ? <p className="mt-torch-8 text-size-meta text-weldoo-slate">Your loaded posts are still here.</p> : null}
          <Button className="mt-torch-12 h-9 rounded-full px-torch-16 text-size-caption" onClick={() => void runRequest(error.kind)}>Try again</Button>
        </div>
      ) : null}
    </section>
  );
}
