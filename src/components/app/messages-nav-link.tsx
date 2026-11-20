"use client";

import { NavigationPending } from "./navigation-pending";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

type MessagesNavLinkProps = {
  initialUnreadCount: number;
  initialCountKnown?: boolean;
  profileId?: string | null;
};

export function MessagesNavLink({
  initialUnreadCount,
  initialCountKnown = true,
  profileId,
}: MessagesNavLinkProps) {
  const [countKnown, setCountKnown] = useState(initialCountKnown);
  const [serverCountKnown, setServerCountKnown] = useState(initialCountKnown);
  const [unreadCount, setUnreadCount] = useState(initialUnreadCount);
  const [serverUnreadCount, setServerUnreadCount] = useState(initialUnreadCount);
  if (serverUnreadCount !== initialUnreadCount || serverCountKnown !== initialCountKnown) {
    setServerCountKnown(initialCountKnown);
    setCountKnown(initialCountKnown);
    setServerUnreadCount(initialUnreadCount);
    setUnreadCount(initialUnreadCount);
  }
  const unreadMessageBadge =
    unreadCount > 99 ? "99+" : String(unreadCount);
  const messagesLabel =
    !countKnown ? "Messages, unread count unavailable"
      : unreadCount > 0 ? `Messages, ${unreadCount} unread` : "Messages";

  const refreshUnreadCount = useCallback(async (signal?: AbortSignal) => {
    try {
      const response = await fetch("/api/messages/unread-count", {
        cache: "no-store",
        signal,
      });

      if (!response.ok) return;

      const payload = (await response.json()) as {
        count?: number;
        status?: string;
      };

      if (payload.status !== "success" || typeof payload.count !== "number" || !Number.isInteger(payload.count) || payload.count < 0) {
        return;
      }

      setUnreadCount(payload.count);
      setCountKnown(true);
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    function refreshWhenVisible() {
      if (document.visibilityState === "visible") {
        void refreshUnreadCount(controller.signal);
      }
    }

    document.addEventListener("visibilitychange", refreshWhenVisible);
    window.addEventListener("focus", refreshWhenVisible);

    return () => {
      controller.abort();
      document.removeEventListener("visibilitychange", refreshWhenVisible);
      window.removeEventListener("focus", refreshWhenVisible);
    };
  }, [refreshUnreadCount]);

  useEffect(() => {
    if (!profileId) return;

    const supabase = createSupabaseBrowserClient();
    const messagesChannel = supabase
      .channel(`messages-unread:${profileId}:${crypto.randomUUID()}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
        },
        () => {
          void refreshUnreadCount();
        },
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          filter: `profile_id=eq.${profileId}`,
          schema: "public",
          table: "message_conversation_participants",
        },
        () => {
          void refreshUnreadCount();
        },
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          filter: `recipient_profile_id=eq.${profileId}`,
          schema: "public",
          table: "contact_requests",
        },
        () => {
          void refreshUnreadCount();
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(messagesChannel);
    };
  }, [profileId, refreshUnreadCount]);

  return (
    <Link prefetch={false}
      aria-label={messagesLabel}
      className="weldoo-header-action"
      href="/messages"
      title={messagesLabel}
    >
      <svg aria-hidden="true" className="h-[19px] w-[19px]" fill="none" viewBox="0 0 24 24">
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
      </svg>
      {countKnown && unreadCount > 0 ? (
        <span className="weldoo-header-badge absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full border-2 border-white bg-weldoo-indigo px-torch-2 text-size-badge font-bold leading-none text-white">
          {unreadMessageBadge}
        </span>
      ) : null}
    <NavigationPending href="/messages"/></Link>
  );
}
