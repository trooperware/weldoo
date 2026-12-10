"use client";
import {useFreemium} from "@/components/plans/freemium";
import { NotificationItemContents } from "@/components/ui/notification-item";

import { PublicImage } from "@/components/ui/public-image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";

import {
  formatNotificationTime,
  type NotificationDropdownData,
  type NotificationDropdownItem,
} from "@/lib/notifications/queries";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

type NotificationType = NotificationDropdownItem["type"];

function BellIcon({ className = "h-[19px] w-[19px]" }: { className?: string }) {
  return (
    <svg aria-hidden="true" className={className} fill="none" viewBox="0 0 24 24">
      <path
        d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
      <path
        d="M13.73 21a2 2 0 0 1-3.46 0"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
    </svg>
  );
}

function NotificationIcon({ type }: { type: NotificationType }) {
  if (type === "post_like") {
    return (
      <svg aria-hidden="true" className="h-[17px] w-[17px]" fill="currentColor" viewBox="0 0 24 24">
        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
      </svg>
    );
  }

  if (type === "post_comment" || type === "contact_request") {
    return (
      <svg aria-hidden="true" className="h-[17px] w-[17px]" fill="none" viewBox="0 0 24 24">
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
      </svg>
    );
  }

  if (type === "course_event_interest") {
    return (
      <svg aria-hidden="true" className="h-[17px] w-[17px]" fill="none" viewBox="0 0 24 24">
        <rect height="18" rx="2" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" width="18" x="3" y="4" />
        <line stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" x1="16" x2="16" y1="2" y2="6" />
        <line stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" x1="8" x2="8" y1="2" y2="6" />
        <line stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" x1="3" x2="21" y1="10" y2="10" />
      </svg>
    );
  }

  if (type === "job_application") {
    return (
      <svg aria-hidden="true" className="h-[17px] w-[17px]" fill="none" viewBox="0 0 24 24">
        <rect height="14" rx="2" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" width="20" x="2" y="7" />
        <path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
      </svg>
    );
  }

  return (
    <svg aria-hidden="true" className="h-[17px] w-[17px]" fill="none" viewBox="0 0 24 24">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
      <circle cx="9" cy="7" r="4" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
      <line stroke="currentColor" strokeLinecap="round" strokeWidth="2" x1="19" x2="19" y1="8" y2="14" />
      <line stroke="currentColor" strokeLinecap="round" strokeWidth="2" x1="22" x2="16" y1="11" y2="11" />
    </svg>
  );
}

function BackIcon() {
  return (
    <svg aria-hidden="true" className="h-[18px] w-[18px]" fill="none" viewBox="0 0 24 24">
      <polyline points="15 18 9 12 15 6" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
    </svg>
  );
}

function NotificationAvatar({ item }: { item: NotificationDropdownItem }) {
  if (item.actorAvatarUrl) {
    return (
      <PublicImage width={76} height={76} sizes="38px"
        alt=""
        className="h-[38px] w-[38px] shrink-0 rounded-full object-cover"
        src={item.actorAvatarUrl}
      />
    );
  }

  if (item.actorInitials) {
    return (
      <span className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-full bg-torch-gradient-indigo text-size-ui font-bold text-white">
        {item.actorInitials}
      </span>
    );
  }

  return (
    <span className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-full bg-weldoo-bg-strong text-weldoo-indigo">
      <NotificationIcon type={item.type} />
    </span>
  );
}

function NotificationRow({
  item,
  onRead,
}: {
  item: NotificationDropdownItem;
  onRead: (id: string) => void;
}) {
  const free=useFreemium();
  const unread = !item.readAt;
  const contents=<NotificationItemContents avatar={<NotificationAvatar item={item}/>} title={item.title} body={item.body} time={formatNotificationTime(item.createdAt)} unread={unread}/>;
  if(free)return <button type="button" className={`torch-notification-row w-full text-left ${unread?'unread':''}`} onClick={()=>{if(unread)onRead(item.id);}}>{contents}</button>;

  return (
    <Link
      className={[
        "torch-notification-row",
        unread
          ? "unread"
          : "",
      ].join(" ")}
      href={item.href}
      onClick={() => onRead(item.id)}
    >
      {contents}
    </Link>
  );
}

function EmptyNotifications() {
  return (
    <div className="flex min-h-[220px] flex-col items-center justify-center px-torch-24 py-torch-40 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-weldoo-bg-strong text-weldoo-indigo">
        <BellIcon className="h-6 w-6" />
      </span>
      <h3 className="mt-torch-16 text-size-body font-bold text-weldoo-ink">
        No notifications yet
      </h3>
      <p className="mt-torch-4 max-w-xs text-size-ui leading-torch-1-4 text-weldoo-muted">
        Updates about messages, jobs, academy events, and your network will appear here.
      </p>
    </div>
  );
}

export function NotificationsPopover({
  initialData,
  profileId,
}: {
  initialData: NotificationDropdownData;
  profileId?: string | null;
}) {
  const [items, setItems] = useState(initialData.items);
  const [unreadCount, setUnreadCount] = useState(initialData.unreadCount);
  const [serverData, setServerData] = useState(initialData);
  const [readError, setReadError] = useState<string | null>(null);
  const [isMarkingAllRead, setIsMarkingAllRead] = useState(false);
  const refreshInFlight = useRef(false);
  const refreshAgain = useRef(false);
  const lastBackgroundRefresh = useRef(0);
  const pendingReads = useRef(new Set<string>());
  const [unavailable, setUnavailable] = useState(Boolean(initialData.unavailable));
  if (serverData !== initialData) {
    setServerData(initialData);
    setItems(initialData.items);
    setUnavailable(Boolean(initialData.unavailable));
    setUnreadCount(initialData.unreadCount);
  }
  const [mobileOpen, setMobileOpen] = useState(false);
  const mobileTriggerRef = useRef<HTMLButtonElement>(null);
  const mobileBackRef = useRef<HTMLButtonElement>(null);
  const closeMobile = useCallback(() => {
    setMobileOpen(false);
    if (mobileTriggerRef.current?.getClientRects().length) mobileTriggerRef.current.focus();
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const pageContent = document.querySelector<HTMLElement>("[data-weldoo-page-content]");
    const previousInert = pageContent?.inert ?? false;
    if (pageContent) pageContent.inert = true;
    mobileBackRef.current?.focus();
    const desktopQuery = window.matchMedia("(min-width: 761px)");
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !document.querySelector("dialog:modal")) closeMobile();
    }
    function handleBreakpointChange(event: MediaQueryListEvent) {
      if (event.matches) closeMobile();
    }
    function handleNavigation(event: MouseEvent) {
      if (event.target instanceof Element && event.target.closest("a[href]")) closeMobile();
    }
    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("click", handleNavigation);
    desktopQuery.addEventListener("change", handleBreakpointChange);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("click", handleNavigation);
      desktopQuery.removeEventListener("change", handleBreakpointChange);
      if (pageContent) pageContent.inert = previousInert;
    };
  }, [mobileOpen, closeMobile]);
  const visibleUnreadCount = useMemo(
    () => items.filter((item) => !item.readAt).length,
    [items],
  );
  const badgeLabel = unreadCount > 9 ? "9+" : String(unreadCount);
  const ariaLabel =
    unavailable ? "Notifications, unread count unavailable"
      : unreadCount > 0 ? `Notifications, ${unreadCount} unread` : "Notifications";
  const refreshNotifications = useCallback(async function refresh(signal?: AbortSignal): Promise<void> {
    if (document.visibilityState !== "visible" || signal?.aborted) return;
    if (refreshInFlight.current) { refreshAgain.current = true; return; }
    refreshInFlight.current = true;
    try {
      const response = await fetch("/api/notifications", {
        cache: "no-store",
        signal,
      });

      if (!response.ok) return;

      const payload = (await response.json()) as {
        data?: NotificationDropdownData;
        status?: string;
      };

      if (payload.status !== "success" || !payload.data) return;

      setItems(payload.data.items);
      setUnavailable(Boolean(payload.data.unavailable));
      setUnreadCount(payload.data.unreadCount);
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
    } finally {
      refreshInFlight.current = false;
      if (refreshAgain.current && !signal?.aborted) {
        refreshAgain.current = false;
        void refresh(signal);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void refreshNotifications(controller.signal);
      }
    }, 60000);

    function refreshWhenVisible() {
      if (document.visibilityState === "visible" && Date.now() - lastBackgroundRefresh.current > 500) {
        lastBackgroundRefresh.current = Date.now();
        void refreshNotifications(controller.signal);
      }
    }

    document.addEventListener("visibilitychange", refreshWhenVisible);
    window.addEventListener("focus", refreshWhenVisible);

    return () => {
      controller.abort();
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
      window.removeEventListener("focus", refreshWhenVisible);
    };
  }, [refreshNotifications]);

  useEffect(() => {
    if (!profileId) return;

    const controller = new AbortController();
    const supabase = createSupabaseBrowserClient();
    const channel = supabase
      .channel(`notifications:${profileId}:${crypto.randomUUID()}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          filter: `recipient_profile_id=eq.${profileId}`,
          schema: "public",
          table: "notifications",
        },
        () => {
          void refreshNotifications(controller.signal);
        },
      )
      .subscribe();

    return () => {
      controller.abort();
      void supabase.removeChannel(channel);
    };
  }, [profileId, refreshNotifications]);

  async function markRead(id: string) {
    const wasUnread = items.some((item) => item.id === id && !item.readAt);
    if (!wasUnread || pendingReads.current.has(id)) return;
    pendingReads.current.add(id);
    setReadError(null);
    try {
      const response = await fetch(`/api/notifications/${id}`, {
        body: JSON.stringify({ action: "mark_read" }),
        headers: { "Content-Type": "application/json" },
        keepalive: true,
        method: "PATCH",
      });
      if (!response.ok) throw new Error("Unable to mark notification as read.");
      await refreshNotifications();
    } catch {
      setReadError("Could not mark notification as read. Please try again.");
    } finally {
      pendingReads.current.delete(id);
    }
  }

  async function markAllRead() {
    if (isMarkingAllRead || (unreadCount === 0 && visibleUnreadCount === 0)) return;
    setIsMarkingAllRead(true);
    setReadError(null);
    try {
      const response = await fetch("/api/notifications", {
        body: JSON.stringify({ action: "mark_all_read" }),
        headers: { "Content-Type": "application/json" },
        method: "PATCH",
      });
      if (!response.ok) throw new Error("Unable to mark notifications as read.");
      await refreshNotifications();
    } catch {
      setReadError("Could not mark notifications as read. Please try again.");
    } finally {
      setIsMarkingAllRead(false);
    }
  }

  const list = unavailable ? (
    <p className="px-torch-16 py-torch-16 text-sm text-weldoo-muted" role="alert">Notifications are temporarily unavailable.</p>
  ) : items.length ? (
    items.map((item) => (
      <NotificationRow item={item} key={item.id} onRead={markRead} />
    ))
  ) : (
    <EmptyNotifications />
  );

  return (
    <>
      <details className="group relative hidden torch-wide:block" data-weldoo-popover>
        <summary
          aria-haspopup="dialog"
          aria-label={ariaLabel}
          className="weldoo-header-action cursor-pointer list-none [&::-webkit-details-marker]:hidden"
          title={ariaLabel}
        >
          <BellIcon />
          {unreadCount > 0 ? (
            <span className="weldoo-header-badge absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full border-2 border-white bg-weldoo-indigo px-torch-2 text-size-badge font-bold leading-none text-white">
              {badgeLabel}
            </span>
          ) : null}
        </summary>
        <div
          aria-label="Notifications"
          className="absolute right-[-8px] top-[48px] z-torch-dropdown w-[380px] max-w-[calc(100vw-32px)] overflow-hidden rounded-2xl border border-weldoo-border-light bg-white shadow-weldoo-xl"
          role="dialog"
        >
          <div className="flex items-center justify-between border-b border-weldoo-border-light px-torch-16 pb-torch-12 pt-torch-16">
            <span className="text-size-lead font-bold text-weldoo-ink">Notifications</span>
            <button
              className="text-size-meta font-semibold text-weldoo-indigo transition hover:opacity-70 disabled:cursor-default disabled:opacity-40"
              disabled={unreadCount === 0 || isMarkingAllRead}
              onClick={markAllRead}
              type="button"
            >
              Mark all as read
            </button>
          </div>
          {readError ? <p className="px-torch-16 py-torch-12 text-xs text-red-700" role="alert">{readError}</p> : null}
          <div className="max-h-[440px] overflow-y-auto">{list}</div>
          <Link
            className="flex h-11 items-center justify-center border-t border-weldoo-border-light text-size-meta font-semibold text-weldoo-indigo transition hover:bg-weldoo-bg"
            href="/notifications"
          >
            View all notifications
          </Link>
        </div>
      </details>

      <button
        aria-label={ariaLabel}
        className="weldoo-header-action torch-wide:hidden"
        onClick={() => setMobileOpen(true)}
        ref={mobileTriggerRef}
        title={ariaLabel}
        type="button"
      >
        <BellIcon />
        {unreadCount > 0 ? (
          <span className="weldoo-header-badge absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full border-2 border-white bg-weldoo-indigo px-torch-2 text-size-badge font-bold leading-none text-white">
            {badgeLabel}
          </span>
        ) : null}
      </button>

      {mobileOpen ? createPortal(
        <section aria-label="Notifications" className="fixed inset-x-0 bottom-[var(--layout-mobile-nav-height)] top-[var(--layout-shell-header-height)] z-torch-overlay overflow-y-auto overscroll-contain bg-white torch-wide:hidden">
          <div className="px-torch-16 pb-0 pt-torch-16">
            <button
              className="mb-torch-12 inline-flex h-9 items-center gap-torch-6 rounded-full border-[1.5px] border-weldoo-border-light bg-white px-torch-14 text-size-meta font-semibold text-weldoo-ink shadow-weldoo-sm transition hover:border-weldoo-indigo hover:text-weldoo-indigo"
              onClick={closeMobile}
              ref={mobileBackRef}
              type="button"
            >
              <BackIcon />
              Back
            </button>
            <div className="mb-torch-4 flex items-center justify-between gap-torch-12">
              <span className="text-lg font-extrabold text-weldoo-ink">
                Notifications
              </span>
              <button
                className="shrink-0 text-size-meta font-semibold text-weldoo-indigo transition hover:opacity-70 disabled:cursor-default disabled:opacity-40"
                disabled={unreadCount === 0 || isMarkingAllRead}
                onClick={markAllRead}
                type="button"
              >
                Mark all as read
              </button>
            </div>
          </div>
          {readError ? <p className="px-torch-16 py-torch-12 text-xs text-red-700" role="alert">{readError}</p> : null}
          <div>{list}</div>
        </section>,
        document.body,
      ) : null}
    </>
  );
}
