"use client";
import { MobileFAB } from "@/components/ui/mobile-controls";
import { ChatBubble } from "@/components/ui/chat-bubble";
import { MessageListItem } from "@/components/ui/message-list-item";
import { SearchField } from "@/components/ui/search-field";
import { NetworkSidebar } from "@/components/network/network-sidebar";
import { Textarea } from "@/components/ui/textarea";

import { Fragment, useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

import { AutoDismissNotice } from "@/components/ui/auto-dismiss-notice";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { RepostPreview } from "@/components/feed/post-repost";
import { sharedPostId } from "@/lib/messages/shared-post";
import { FeedDialog } from "@/components/feed/feed-dialog";
import { PublicProfileImage } from "@/components/profile/public-profile-image";

import type {
  MessageConversationListItem,
  MessageItem,
  MessageRecipientSuggestion,
} from "@/lib/messages/queries";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

type MessagesInboxProps = {
  preferencesEnabled?:boolean;
  conversations: MessageConversationListItem[];
  currentProfile: {
    publicProfileHref?: string|null;
    location?: string|null;
    avatarUrl?: string | null;
    displayName: string;
    headline?: string | null;
    profileType?: string | null;
  };
  currentProfileId: string;
  initialConversationId?: string | null;
  loadError?: string | null;
  entryError?: string | null;
  initialRecipient?: MessageRecipientSuggestion | null;
  /** The latest thread was opened by default, not chosen by the member. */
  autoOpened?: boolean;
};

const quickReplies = [
  "Sounds good!",
  "Let me check my calendar",
  "Thanks for reaching out",
];

function formatShortDate(value: string | null) {
  if (!value) return "";

  const date = new Date(value);
  const now = new Date();
  const sameDay = date.toDateString() === now.toDateString();

  return new Intl.DateTimeFormat("en", sameDay
    ? { hour: "2-digit", minute: "2-digit" }
    : { day: "numeric", month: "short" }).format(date);
}

function getMessageDayKey(value: string) {
  const date = new Date(value);

  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

function formatMessageTime(value: string) {
  return new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" }).format(new Date(value));
}

function formatMessageDay(value: string) {
  const date = new Date(value);
  const now = new Date();
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);

  if (date.toDateString() === now.toDateString()) return "Today";
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";

  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "long",
    year: date.getFullYear() === now.getFullYear() ? undefined : "numeric",
  }).format(date);
}

function getInitial(name: string) {
  return name.trim().slice(0, 1).toUpperCase() || "W";
}

function Avatar({
  name,
  src,
  size = "md",
}: {
  name: string;
  size?: "sm" | "md" | "lg";
  src?: string | null;
}) {
  const sizeClass =
    size === "lg" ? "h-11 w-11 text-base" : size === "sm" ? "h-9 w-9 text-sm" : "h-10 w-10 text-sm";

  return (
    <div
      className={[
        "flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-torch-gradient-indigo font-bold text-white",
        sizeClass,
      ].join(" ")}
    >
      <PublicProfileImage className="h-full w-full object-cover" fallback={getInitial(name)} src={src} />
    </div>
  );
}

function normalize(value: string) {
  return value.trim().toLowerCase();
}

type MessageApiPayload = {
  conversationId?: string;
  message?: string;
  sentMessage?: MessageItem;
  status?: string;
};

type MessagesInboxPayload = {
  conversations?: MessageConversationListItem[];
  status?: string;
};

async function readMessageApiPayload(response: Response): Promise<MessageApiPayload> {
  const contentType = response.headers.get("content-type") ?? "";

  if (!contentType.includes("application/json")) {
    return {
      message:
        response.status >= 500
          ? "Supabase is not responding right now. Please try again in a few minutes."
          : "Unable to send the message.",
      status: "error",
    };
  }

  try {
    const payload = (await response.json()) as MessageApiPayload;
    const message = payload.message ?? "";

    if (message.includes("<!DOCTYPE html>") || message.includes("Connection timed out")) {
      return {
        ...payload,
        message:
          "Supabase is not responding right now. Please try again in a few minutes.",
        status: "error",
      };
    }

    return payload;
  } catch {
    return {
      message: "Unable to read the server response. Please try again.",
      status: "error",
    };
  }
}

function ComposeIcon() {
  return (
    <svg aria-hidden="true" className="h-[15px] w-[15px]" fill="none" viewBox="0 0 24 24">
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
      <path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
    </svg>
  );
}

function MessageIcon() {
  return (
    <svg aria-hidden="true" className="h-12 w-12" fill="none" viewBox="0 0 24 24">
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
    </svg>
  );
}

function StarIcon({active=false}:{active?:boolean}) {
  return (
    <svg aria-hidden="true" className="h-[17px] w-[17px]" fill={active?"currentColor":"none"} viewBox="0 0 24 24">
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
    </svg>
  );
}

function SendIcon() {
  return (
    <svg aria-hidden="true" className="h-[18px] w-[18px]" fill="none" viewBox="0 0 24 24">
      <line x1="22" x2="11" y1="2" y2="13" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
      <polygon points="22 2 15 22 11 13 2 9 22 2" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
    </svg>
  );
}

function BackIcon() {
  return (
    <svg aria-hidden="true" className="h-4 w-4" fill="none" viewBox="0 0 24 24">
      <polyline points="15 18 9 12 15 6" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
    </svg>
  );
}

export function MessagesInbox({
  preferencesEnabled=false,
  conversations,
  currentProfile,
  currentProfileId,
  initialConversationId,
  loadError,
  entryError,
  initialRecipient,
  autoOpened = false,
}: MessagesInboxProps) {
  const router = useRouter();
  const [conversationItems, setConversationItems] = useState(conversations);
  const [serverConversations, setServerConversations] = useState(conversations);
  if (serverConversations !== conversations) { setServerConversations(conversations); setConversationItems(conversations); }
  const [inboxError, setInboxError] = useState(loadError ?? null);
  const [readError, setReadError] = useState<string | null>(null);
  const [recipientError, setRecipientError] = useState<string | null>(null);
  const [recipientsLoading, setRecipientsLoading] = useState(false);
  const [recipientAttempt, setRecipientAttempt] = useState(0);
  const sendLock = useRef(false);
  // v29: wide screens open the latest thread; small ones show the list first.
  const [threadBehindList, setThreadBehindList] = useState(autoOpened);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(
    initialConversationId ?? null,
  );
  const [inboxFilters,setInboxFilters]=useState<Array<'unread'|'starred'>>([]);
  const [deleteOpen,setDeleteOpen]=useState(false),[preferenceBusy,setPreferenceBusy]=useState(false);
  const preferenceLock=useRef(false);
  const [search, setSearch] = useState("");
  const [reply, setReply] = useState("");
  const [composeOpen, setComposeOpen] = useState(Boolean(initialRecipient));
  const [recipientQuery, setRecipientQuery] = useState("");
  const [recipientSuggestions, setRecipientSuggestions] = useState<MessageRecipientSuggestion[]>([]);
  const [selectedRecipient, setSelectedRecipient] = useState<MessageRecipientSuggestion | null>(initialRecipient ?? null);
  const [composeBody, setComposeBody] = useState("");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const refreshTimerRef = useRef<number | null>(null);
  const lastAutoScrollTargetRef = useRef<string | null>(null);
  const messagesScrollRef = useRef<HTMLDivElement | null>(null);

  const refreshConversations = useCallback(async (signal?: AbortSignal) => {
    try {
      const response = await fetch("/api/messages/conversations", {
        cache: "no-store",
        signal,
      });

      if (!response.ok) throw new Error("Could not refresh messages.");

      const payload = (await response.json()) as MessagesInboxPayload;

      if (payload.status !== "success" || !payload.conversations) throw new Error("Could not refresh messages.");

      setConversationItems(payload.conversations);
      setInboxError(null);
    } catch (error) {
      if (signal?.aborted || error instanceof DOMException && error.name === "AbortError") return;
      setInboxError("Could not refresh messages. Please try again.");
    }
  }, []);

  const scheduleRefreshConversations = useCallback(() => {
    if (refreshTimerRef.current) {
      window.clearTimeout(refreshTimerRef.current);
    }

    refreshTimerRef.current = window.setTimeout(() => {
      refreshTimerRef.current = null;
      void refreshConversations();
    }, 160);
  }, [refreshConversations]);

  async function changePreference(action:'star'|'delete',enabled=false){
    if(!activeConversationId||preferenceLock.current)return;
    const id=activeConversationId;preferenceLock.current=true;setPreferenceBusy(true);setErrorMessage(null);
    try{const response=await fetch(`/api/messages/conversations/${id}/preferences`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify(action==='star'?{action,enabled}:{action})});if(!response.ok)throw new Error('Could not save the conversation change. Refresh before trying again.');
      if(action==='delete'){setConversationItems(items=>items.filter(item=>item.id!==id));setActiveConversationId(null);setDeleteOpen(false);router.replace('/messages?view=inbox',{scroll:false});}
      else setConversationItems(items=>items.map(item=>item.id===id?{...item,starred:enabled}:item));
      await refreshConversations();
      router.refresh();
    }catch(error){setErrorMessage(error instanceof Error?error.message:'Could not update conversation.');}finally{preferenceLock.current=false;setPreferenceBusy(false);}
  }

  useEffect(() => {
    const controller = new AbortController();

    function refreshWhenVisible() {
      if (document.visibilityState === "visible") {
        void refreshConversations(controller.signal);
      }
    }

    document.addEventListener("visibilitychange", refreshWhenVisible);
    window.addEventListener("focus", refreshWhenVisible);

    return () => {
      controller.abort();
      document.removeEventListener("visibilitychange", refreshWhenVisible);
      window.removeEventListener("focus", refreshWhenVisible);
    };
  }, [refreshConversations]);

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    const channel = supabase
      .channel(`messages-inbox:${currentProfileId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "messages",
        },
        scheduleRefreshConversations,
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          filter: `profile_id=eq.${currentProfileId}`,
          schema: "public",
          table: "message_conversation_participants",
        },
        scheduleRefreshConversations,
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "message_conversations",
        },
        scheduleRefreshConversations,
      )
      .subscribe();

    return () => {
      if (refreshTimerRef.current) {
        window.clearTimeout(refreshTimerRef.current);
        refreshTimerRef.current = null;
      }
      void supabase.removeChannel(channel);
    };
  }, [currentProfileId, scheduleRefreshConversations]);

  useEffect(() => {
    // On small screens the automatically opened thread stays behind the list, so it is still unread.
    if (!activeConversationId || (threadBehindList && window.matchMedia("(max-width: 960px)").matches)) return;

    const activeConversation = conversationItems.find(
      (conversation) => conversation.id === activeConversationId,
    );

    if (!activeConversation || activeConversation.unreadCount === 0) return;

    let cancelled = false;

    async function markRead() {
      try {
      const response = await fetch(`/api/messages/conversations/${activeConversationId}/read`, { method: "PATCH", signal: AbortSignal.timeout(15000) });
      const payload = await response.json();
      if (!response.ok || payload.status !== "success") throw new Error("Read update failed");

      if (cancelled) return;
      setReadError(null);

      setConversationItems((items) =>
        items.map((item) =>
          item.id === activeConversationId
            ? { ...item, lastReadAt: new Date().toISOString(), unreadCount: 0 }
            : item,
        ),
      );
      } catch { if (!cancelled) setReadError("Could not mark this conversation as read. Try refreshing."); }
    }

    void markRead();

    return () => {
      cancelled = true;
    };
  }, [activeConversationId, conversationItems, threadBehindList]);

  useEffect(() => {
    if (!composeOpen || selectedRecipient) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        setRecipientsLoading(true); setRecipientError(null);
        const response = await fetch(
          `/api/messages/recipients?q=${encodeURIComponent(recipientQuery)}`,
          { signal: controller.signal },
        );
        const payload = (await response.json()) as {
          recipients?: MessageRecipientSuggestion[];
          status?: string;
        };
        if (controller.signal.aborted) return;
        if (!response.ok || payload.status !== "success" || !payload.recipients) throw new Error("Recipient search failed");
        setRecipientSuggestions(payload.recipients ?? []);
      } catch (error) {
        if (controller.signal.aborted || error instanceof DOMException && error.name === "AbortError") return;
        setRecipientSuggestions([]);
        setRecipientError("Could not load recipients. Try searching again.");
      } finally { if (!controller.signal.aborted) setRecipientsLoading(false); }
    }, 220);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [recipientQuery, composeOpen, recipientAttempt, selectedRecipient]);

  const filteredConversations = useMemo(() => {
    const query = normalize(search);
    return conversationItems.filter((conversation) => {
      if(inboxFilters.length && !inboxFilters.some(filter => filter==="unread" ? conversation.unreadCount>0 : conversation.starred))return false;
      const participantText = conversation.participants
        .map((participant) => `${participant.display_name ?? ""} ${participant.headline ?? ""}`)
        .join(" ");
      const messageText = conversation.messages.map((message) => message.body).join(" ");

      return normalize(`${participantText} ${messageText}`).includes(query);
    });
  }, [conversationItems, search, inboxFilters]);

  const activeConversation =
    conversationItems.find((conversation) => conversation.id === activeConversationId) ?? null;
  const activeConversationLastMessageId = activeConversation?.lastMessage?.id ?? null;
  const activeProfile = activeConversation?.otherParticipant;
  const threadVisible = activeConversation !== null && !threadBehindList;
  const activeName = activeProfile?.display_name ?? "Unavailable member";


  function selectConversation(conversationId: string) {
    if (isPending) return;
    if (conversationId === activeConversationId && !threadBehindList) return;
    setThreadBehindList(false);

    setReply(""); setErrorMessage(null); setReadError(null);
    setActiveConversationId(conversationId);
    router.replace(`/messages?conversation=${conversationId}`, { scroll: false });
  }

  useEffect(() => {
    const scrollContainer = messagesScrollRef.current;

    if (!scrollContainer || !activeConversationId) return;

    const scrollTarget = `${activeConversationId}:${activeConversationLastMessageId ?? "empty"}`;

    if (lastAutoScrollTargetRef.current === scrollTarget) return;

    const previousConversationId =
      lastAutoScrollTargetRef.current?.split(":")[0] ?? null;
    const changedConversation = previousConversationId !== activeConversationId;

    lastAutoScrollTargetRef.current = scrollTarget;
    scrollContainer.scrollTo({
      behavior: changedConversation || window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      top: scrollContainer.scrollHeight,
    });
  }, [activeConversationId, activeConversationLastMessageId]);

  async function sendReply() {
    if (!activeConversation?.canReply || isPending || sendLock.current) return;
    if (!reply.trim() || reply.trim().length > 4000) { setErrorMessage("Write a message of 1–4000 characters."); return; }
    sendLock.current = true; setErrorMessage(null); setStatusMessage(null);
    startTransition(async () => {
      try {
        const response = await fetch(`/api/messages/conversations/${activeConversation.id}/messages`, {
          body: JSON.stringify({ message: reply }), headers: { "Content-Type": "application/json" }, method: "POST", signal: AbortSignal.timeout(15000),
        });
        const payload = await readMessageApiPayload(response);
        if (!response.ok || payload.status !== "success" || !payload.sentMessage) {
          setErrorMessage(payload.message ?? "Unable to send the message.");
          if ([403,404,409].includes(response.status)) await refreshConversations();
          return;
        }
        const sentMessage = payload.sentMessage;
        setConversationItems((items) => items.map((item) => item.id === activeConversation.id ? {
          ...item, lastMessage: sentMessage, last_message_at: sentMessage.created_at,
          messages: item.messages.some((m) => m.id === sentMessage.id) ? item.messages : [...item.messages, sentMessage],
        } : item));
        setReply(""); setStatusMessage("Message sent.");
        router.refresh();
      } catch { setErrorMessage("Could not confirm delivery. Refresh the conversation before trying again."); }
      finally { sendLock.current = false; }
    });
  }

  async function sendComposedMessage() {
    if (!selectedRecipient || isPending || sendLock.current) return;
    if (!composeBody.trim() || composeBody.trim().length > 4000) { setErrorMessage("Write a message of 1–4000 characters."); return; }
    sendLock.current = true; setErrorMessage(null); setStatusMessage(null);
    startTransition(async () => {
      try {
        const response = await fetch("/api/messages/conversations", {
          body: JSON.stringify({ message: composeBody, recipientProfileId: selectedRecipient.id }),
          headers: { "Content-Type": "application/json" }, method: "POST", signal: AbortSignal.timeout(15000),
        });
        const payload = await readMessageApiPayload(response);
        if (!response.ok || payload.status !== "success" || !payload.conversationId) {
          setErrorMessage(payload.message ?? "Unable to send the message.");
          if ([403,404,409].includes(response.status)) { setSelectedRecipient(null); await refreshConversations(); }
          return;
        }
        setComposeOpen(false); setComposeBody(""); setRecipientQuery(""); setSelectedRecipient(null);
        setStatusMessage("Message sent."); setActiveConversationId(payload.conversationId);
        router.replace(`/messages?conversation=${payload.conversationId}`, { scroll: false });
        await refreshConversations();
        router.refresh();
      } catch { setErrorMessage("Could not confirm delivery. Check the inbox before trying again."); }
      finally { sendLock.current = false; }
    });
  }

  return (
    <>
      {!threadVisible ? <MobileFAB label="New message" pencil disabled={isPending} onClick={() => { setErrorMessage(null); setComposeOpen(true); }} /> : null}
      <section className="torch-messages-layout">
        <div className="grid h-full min-h-0 min-w-0 grid-cols-1 gap-torch-24 torch-desktop:grid-cols-[225px_minmax(0,1fr)]">
          <NetworkSidebar avatarUrl={currentProfile.avatarUrl} displayName={currentProfile.displayName} headline={currentProfile.headline} profileType={currentProfile.profileType} location={currentProfile.location} publicProfileHref={currentProfile.publicProfileHref} isAuthenticated/>


          <div className="flex min-h-0 min-w-0 flex-col">
            <div className="mb-torch-16 hidden torch-wide:flex h-8 items-center justify-between gap-torch-12 px-torch-16 torch-wide:px-0">
              <h1 className="text-[18px] font-extrabold tracking-[-.3px] text-weldoo-ink">
                Messages
              </h1>
              <button aria-label="Refresh inbox" title="Refresh inbox" className="ml-auto inline-flex h-8 w-8 items-center justify-center rounded-full border-[1.5px] border-weldoo-border-light text-weldoo-muted transition hover:border-weldoo-indigo hover:text-weldoo-indigo disabled:opacity-50" disabled={isPending} onClick={() => void refreshConversations()} type="button"><svg aria-hidden="true" className="h-[15px] w-[15px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12a9 9 0 1 1-3-6.7L21 8M21 3v5h-5"/></svg></button>
              <button
                aria-label="New message"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border-[1.5px] border-weldoo-border-light text-weldoo-muted transition hover:border-weldoo-indigo hover:text-weldoo-indigo focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-weldoo-indigo"
                disabled={isPending} onClick={() => { setErrorMessage(null); setComposeOpen(true); }}
                title="New message"
                type="button"
              >
                <ComposeIcon />
              </button>
            </div>

            {entryError ? <div className="mb-torch-12 rounded-xl bg-white px-torch-16 py-torch-12 text-sm text-weldoo-slate" role="alert">{entryError} <Link className="inline-flex min-h-11 items-center font-semibold text-weldoo-indigo" href="/network">Back to Network</Link></div> : null}
            {inboxError || readError ? <div className="mb-torch-12 rounded-xl bg-red-50 px-torch-16 py-torch-8 text-sm text-red-700" role="alert"><p>{inboxError ?? readError}</p><button className="min-h-11 font-semibold underline" onClick={() => { setReadError(null); void refreshConversations(); }} type="button">Refresh messages</button></div> : null}
            <div className="grid min-h-0 min-w-0 grid-cols-1 flex-1 overflow-hidden border-weldoo-border-light bg-white shadow-weldoo-sm torch-wide:rounded-torch-lg torch-wide:border torch-desktop:grid-cols-[340px_minmax(0,1fr)]">
              <aside
                className={[
                  "min-h-0 min-w-0 border-r border-weldoo-border-light bg-white",
                  threadVisible ? "hidden torch-desktop:block" : "block",
                ].join(" ")}
              >
                <div className={`v29-inbox-search px-torch-16 pt-torch-16 torch-wide:px-[18px] torch-wide:pt-[18px] ${preferencesEnabled ? "pb-torch-12" : "border-b border-weldoo-border-light pb-torch-14"}`}>
                  {inboxError ? (
                    <p className="mb-torch-12 rounded-weldoo-sm bg-red-50 px-torch-12 py-torch-8 text-sm font-medium leading-torch-1-4 text-red-600">
                      {inboxError}
                    </p>
                  ) : null}
                  <SearchField aria-label="Search messages" id="messages-search" onChange={event=>setSearch(event.target.value)} placeholder="Search messages…" value={search}/>

                </div>

                {preferencesEnabled?<div className="v29-inbox-filters flex gap-torch-6 border-b border-weldoo-border-light px-torch-16 pb-torch-14 torch-wide:px-[18px]">{(['all','unread','starred'] as const).map(filter=><button key={filter} type="button" aria-pressed={(filter==="all" ? !inboxFilters.length : inboxFilters.includes(filter))} onClick={()=>setInboxFilters(current=>filter==="all"?[]:current.includes(filter)?current.filter(value=>value!==filter):[...current,filter])} className={`torch-filter-chip ${(filter==="all" ? !inboxFilters.length : inboxFilters.includes(filter))?'active':''}`}>{filter==='starred'?'★ ':''}{filter[0].toUpperCase()+filter.slice(1)}</button>)}</div>:null}
                {filteredConversations.length ? (
                  <div className="max-h-[calc(100dvh-14rem)] overflow-y-auto torch-desktop:max-h-none">
                    {filteredConversations.map((conversation) => {
                      const profile = conversation.otherParticipant;
                      const name = profile?.display_name ?? "Weldoo member";
                      const lastMessage = conversation.lastMessage;
                      const fromCurrentUser =
                        lastMessage?.sender_profile_id === currentProfileId;

                      return (
                        <MessageListItem key={conversation.id} name={name} avatar={<Avatar name={name} src={profile?.avatar_url}/>} time={formatShortDate(conversation.last_message_at ?? conversation.created_at)} preview={lastMessage ? `${fromCurrentUser ? "You: " : ""}${sharedPostId(lastMessage.body) ? "Shared a post" : lastMessage.body}` : "No messages yet"} unreadCount={conversation.unreadCount} selected={conversation.id === activeConversationId} onSelect={()=>selectConversation(conversation.id)}/>
                      );
                    })}
                  </div>
                ) : (
                  <div className="flex min-h-[320px] flex-col items-center justify-center px-torch-24 text-center">
                    <div className="mb-torch-12 text-weldoo-muted/40">
                      <MessageIcon />
                    </div>
                    <h2 className="text-sm font-bold text-weldoo-ink">No conversations found</h2>
                    <p className="mt-torch-4 max-w-[260px] text-sm leading-torch-1-4 text-weldoo-muted">
                      {inboxError
                        ? "Please try again to load your conversations."
                        : "Start a message from the compose button or clear your search."}
                    </p>
                  </div>
                )}
              </aside>

              <main
                className={[
                  "min-h-0 min-w-0 flex-col bg-white",
                  threadVisible ? "flex" : "hidden torch-desktop:flex",
                ].join(" ")}
              >
                {activeConversation ? (
                  <>
                    <div className="flex shrink-0 items-center gap-torch-12 border-b border-weldoo-border-light bg-white px-torch-16 py-torch-14 torch-wide:px-torch-20">
                      <button
                        disabled={isPending}
                        className="inline-flex h-8 items-center justify-center gap-torch-6 rounded-full border border-weldoo-border-light px-torch-12 text-size-caption font-bold text-weldoo-slate transition hover:border-weldoo-indigo hover:text-weldoo-indigo torch-desktop:hidden"
                        onClick={() => { setActiveConversationId(null); setReply(""); router.replace("/messages?view=inbox", { scroll: false }); }}
                        type="button"
                      >
                        <BackIcon />
                        Back
                      </button>
                      <Avatar name={activeName} size="lg" src={activeProfile?.avatar_url} />
                      <div className="min-w-0 flex-1">
                        <h2 className="truncate text-[14px] font-bold text-weldoo-ink">
                          {activeProfile?.href ? <Link className="hover:text-weldoo-indigo hover:underline" href={activeProfile.href}>{activeName}</Link> : activeName}
                        </h2>
                        <p className="truncate text-size-caption text-weldoo-muted">
                          {activeProfile?.headline ?? "Weldoo member"}
                        </p>
                      </div>
                      {preferencesEnabled?<div className="flex items-center gap-torch-8">
                        <button
                          aria-label={activeConversation.starred?"Unstar conversation":"Star conversation"}
                          aria-pressed={Boolean(activeConversation.starred)} disabled={preferenceBusy} onClick={()=>void changePreference("star",!activeConversation.starred)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-weldoo-border-light text-weldoo-muted transition hover:border-weldoo-indigo hover:text-weldoo-indigo"
                          type="button"
                        >
                          <span className={activeConversation.starred?"text-amber-500":""}><StarIcon active={activeConversation.starred}/></span>
                        </button>
                        <button
                          aria-label="Delete conversation" disabled={preferenceBusy} onClick={()=>setDeleteOpen(true)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-weldoo-border-light text-weldoo-muted transition hover:border-weldoo-indigo hover:text-weldoo-indigo"
                          type="button"
                        >
                          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7"/></svg>
                        </button>
                      </div>:null}
                    </div>

                    <div
                      className="min-h-0 flex-1 overflow-y-auto bg-[var(--torch-bg)] torch-wide:bg-white p-torch-16 torch-wide:px-torch-24 torch-wide:py-torch-20"
                      ref={messagesScrollRef}
                    >
                      {activeConversation.messages.length ? (
                        activeConversation.messages.map((message, index) => {
                          const fromCurrentUser = message.sender_profile_id === currentProfileId;
                          const previousMessage = activeConversation.messages[index - 1];
                          const nextMessage = activeConversation.messages[index + 1];
                          const endsGroup = !nextMessage || nextMessage.sender_profile_id !== message.sender_profile_id || getMessageDayKey(nextMessage.created_at) !== getMessageDayKey(message.created_at);
                          const showDaySeparator =
                            !previousMessage ||
                            getMessageDayKey(previousMessage.created_at) !==
                              getMessageDayKey(message.created_at);

                          return (
                            <Fragment key={message.id}>
                              {showDaySeparator ? (
                                <div className="relative my-torch-20 text-center text-size-badge font-semibold uppercase tracking-[0.07em] text-weldoo-muted before:absolute before:left-0 before:right-0 before:top-1/2 before:h-px before:bg-weldoo-border-light">
                                  <span className="relative z-torch-raised bg-[var(--torch-bg)] torch-wide:bg-white px-torch-12">
                                    {formatMessageDay(message.created_at)}
                                  </span>
                                </div>
                              ) : null}
                              <ChatBubble outgoing={fromCurrentUser} name={fromCurrentUser ? currentProfile.displayName : activeName} avatarUrl={fromCurrentUser ? currentProfile.avatarUrl : activeProfile?.avatar_url} continued={!showDaySeparator && previousMessage?.sender_profile_id === message.sender_profile_id} sentAt={formatMessageTime(message.created_at)} time={endsGroup ? formatShortDate(message.created_at) : undefined}>
                                {sharedPostId(message.body) ? <div><p className="text-size-caption font-semibold">Shared a post</p><RepostPreview original={message.sharedPost ?? null}/></div> : message.body}
                              </ChatBubble>
                            </Fragment>
                          );
                        })
                      ) : (
                        <div className="flex h-full min-h-[260px] items-center justify-center text-center text-sm text-weldoo-muted">
                          Send the first message in this conversation.
                        </div>
                      )}
                    </div>

                    <div className="shrink-0 bg-white">
                      {!activeConversation.canReply ? <p className="border-t border-weldoo-border-light px-torch-16 py-torch-12 text-sm text-weldoo-muted" role="status">Messaging is unavailable. An accepted connection with an active member is required. Your conversation history is kept.</p> : null}
                      <AutoDismissNotice
                        className="mx-torch-16 mb-torch-12 torch-wide:mx-torch-20"
                        message={statusMessage}
                      />
                      {errorMessage ? <div className="mx-torch-16 mb-torch-12 text-sm text-red-600" role="alert"><p>{errorMessage}</p><button className="min-h-11 font-semibold underline" onClick={() => void refreshConversations()} type="button">Refresh conversation</button></div> : null}
                      <div className="torch-chat-quick-replies flex torch-wide:flex-wrap gap-torch-8 px-torch-16 pb-0 pt-torch-8 torch-wide:px-torch-20">
                        {quickReplies.map((text) => (
                          <button
                            className="h-torch-chip shrink-0 whitespace-nowrap rounded-full border-[1.5px] border-weldoo-indigo bg-white px-torch-14 text-size-meta font-medium text-weldoo-indigo transition hover:bg-weldoo-indigo/[0.06]"
                            key={text}
                            disabled={isPending || !activeConversation.canReply} onClick={() => setReply(text)}
                            type="button"
                          >
                            {text}
                          </button>
                        ))}
                      </div>
                      <div className="torch-chat-compose">
                        <div className="min-w-0 flex-1">
                          <textarea
                            aria-label="Message reply"
                            className="torch-field torch-textarea"
                            disabled={isPending || !activeConversation.canReply}
                            maxLength={4000}
                            id="message-reply"
                            onChange={(event) => setReply(event.target.value)}
                            placeholder="Write a message…"
                            value={reply}
                          />
                        </div>
                        <button
                          aria-label="Send message"
                          className="torch-button torch-button-primary torch-button-lg torch-chat-send"
                          disabled={isPending || !activeConversation.canReply || reply.trim().length === 0 || reply.trim().length > 4000}
                          onClick={sendReply}
                          type="button"
                        >
                          <SendIcon /><span className="torch-wide:sr-only">Send</span>
                        </button>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="flex flex-1 items-center justify-center px-torch-24 text-center text-weldoo-muted">
                    <div>
                      <div className="mx-auto mb-torch-12 text-weldoo-muted/25">
                        <MessageIcon />
                      </div>
                      <p className="text-sm font-semibold text-weldoo-ink">
                        Select a conversation to start reading
                      </p>
                    </div>
                  </div>
                )}
              </main>
            </div>
          </div>
        </div>
      </section>

      <FeedDialog open={deleteOpen} busy={preferenceBusy} onOpenChange={setDeleteOpen} title="Delete conversation" size="compact" footer={<><Button variant="ghost" disabled={preferenceBusy} onClick={()=>setDeleteOpen(false)}>Cancel</Button><Button variant="danger" disabled={preferenceBusy} onClick={()=>void changePreference('delete')}>Delete</Button></>}><p className="text-sm leading-torch-1-4 text-weldoo-slate">Are you sure you want to delete your conversation with <strong>{activeConversation?.otherParticipant?.display_name??'this member'}</strong>? This action cannot be undone.</p>{errorMessage?<p role="alert" className="mt-torch-12 text-sm text-red-600">{errorMessage}</p>:null}</FeedDialog>
      <FeedDialog mobileMode="detail" busy={isPending}
        description="Search accepted connections and send a short first message."
        footer={
          <>
            <Button
              disabled={isPending}
              onClick={() => setComposeOpen(false)}
              variant="ghost"
            >
              Cancel
            </Button>
            <Button
              disabled={isPending || !selectedRecipient || composeBody.trim().length === 0 || composeBody.trim().length > 4000}
              onClick={sendComposedMessage}
            >
              Send message
            </Button>
          </>
        }
        onOpenChange={setComposeOpen}
        open={composeOpen}
        title="New message"
      >
        <div className="space-y-torch-16">
          <Input
            id="recipient-search"
            label="To"
            onChange={(event) => {
              setRecipientQuery(event.target.value);
              setSelectedRecipient(null);
            }}
            placeholder="Search by name or headline"
            value={selectedRecipient?.display_name ?? recipientQuery}
          />
          <div className="max-h-52 overflow-y-auto rounded-weldoo-sm border border-weldoo-border-light">
            {selectedRecipient ? <div className="flex items-center justify-between gap-torch-12 px-torch-12 py-torch-8 text-sm"><span className="min-w-0 font-semibold [overflow-wrap:anywhere]">{selectedRecipient.display_name}</span><button className="min-h-11 shrink-0 text-xs font-semibold text-weldoo-indigo" onClick={() => { setSelectedRecipient(null); setRecipientQuery(""); }} type="button">Change recipient</button></div> : recipientError ? <div className="p-torch-12 text-sm text-red-600" role="alert"><p>{recipientError}</p><button className="min-h-11 font-semibold underline" onClick={() => setRecipientAttempt(recipientAttempt + 1)} type="button">Retry recipients</button></div> : recipientsLoading ? <p className="p-torch-12 text-sm text-weldoo-muted" role="status">Loading connections…</p> : recipientSuggestions.length ? (
              recipientSuggestions.map((recipient) => (
                <button
                  className={[
                    "flex w-full items-center gap-torch-12 border-b border-weldoo-border-light px-torch-12 py-torch-10 text-left last:border-b-0 hover:bg-weldoo-bg",
                  ].join(" ")}
                  key={recipient.id}
                  onClick={() => setSelectedRecipient(recipient)}
                  type="button"
                >
                  <Avatar name={recipient.display_name ?? "Weldoo member"} size="sm" src={recipient.avatar_url} />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-weldoo-ink">
                      {recipient.display_name ?? "Weldoo member"}
                    </p>
                    <p className="truncate text-size-caption text-weldoo-muted">
                      {recipient.headline ?? "Weldoo member"}
                    </p>
                  </div>
                </button>
              ))
            ) : (
              <p className="px-torch-12 py-torch-16 text-sm text-weldoo-muted">
                No recipients found.
              </p>
            )}
          </div>
          <Textarea
            aria-label="Message"
            id="compose-message"
            label="Message"
            maxLength={4000}
            onChange={(event) => setComposeBody(event.target.value)}
            placeholder="Write a short message"
            value={composeBody}
          />
          {errorMessage ? <div className="text-sm text-red-600" role="alert">{errorMessage} <Link className="inline-flex min-h-11 items-center underline" href="/messages">Check inbox</Link></div> : null}
        </div>
      </FeedDialog>
    </>
  );
}
