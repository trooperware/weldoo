import type { Metadata } from "next";
import Link from "next/link";

import { AppShell } from "@/components/app/app-shell";
import { ContactRequestActions } from "@/components/contact/contact-request-actions";
import { Badge } from "@/components/ui";
import { getAppShellAuth, requireCompletedOnboarding } from "@/lib/auth/session";
import {
  getContactRequestsForProfile,
  type ContactRequestListItem,
} from "@/lib/contact/queries";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  description: "Review incoming and outgoing Weldoo contact requests.",
  title: "Messages | Weldoo",
};

type ContactRequestsPageProps = {
  searchParams: Promise<{
    request?: string;
  }>;
};

type ConversationMode = "incoming" | "outgoing";
type Conversation = {
  item: ContactRequestListItem;
  mode: ConversationMode;
};

function formatShortDate(value: string) {
  const date = new Date(value);
  const now = new Date();
  const sameDay = date.toDateString() === now.toDateString();

  if (sameDay) {
    return new Intl.DateTimeFormat("en", {
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);
  }

  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short",
  }).format(date);
}

function formatFullDate(value: string) {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function getInitial(name: string) {
  return name.trim().slice(0, 1).toUpperCase() || "W";
}

function getRequestState(item: ContactRequestListItem, mode: ConversationMode) {
  if (item.archived_at) return "Archived";
  if (mode === "outgoing") return "Sent";
  if (!item.read_at) return "New";
  return "Reviewed";
}

function MessageIcon() {
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
      <path
        d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.5"
      />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-weldoo-muted" fill="none" viewBox="0 0 24 24">
      <circle cx="11" cy="11" r="8" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
      <line x1="21" x2="16.65" y1="21" y2="16.65" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
    </svg>
  );
}

function ProfileIcon() {
  return (
    <svg aria-hidden="true" className="h-[15px] w-[15px]" fill="none" viewBox="0 0 24 24">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
      <circle cx="12" cy="7" r="4" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
    </svg>
  );
}

function SendIcon() {
  return (
    <svg aria-hidden="true" className="h-[17px] w-[17px]" fill="none" viewBox="0 0 24 24">
      <line x1="22" x2="11" y1="2" y2="13" stroke="white" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
      <polygon points="22 2 15 22 11 13 2 9 22 2" stroke="white" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
    </svg>
  );
}

function MessageListItem({
  active,
  item,
  mode,
}: {
  active: boolean;
  item: ContactRequestListItem;
  mode: ConversationMode;
}) {
  const profile = item.otherProfile;
  const name = profile?.display_name ?? "Weldoo member";
  const unread = mode === "incoming" && !item.read_at && !item.archived_at;
  const state = getRequestState(item, mode);

  return (
    <Link
      className={[
        "relative flex items-start gap-torch-12 border-b border-weldoo-border-light px-torch-16 py-torch-14 transition hover:bg-weldoo-bg-strong torch-wide:px-torch-16",
        active
          ? "bg-weldoo-indigo/[0.06] before:absolute before:bottom-0 before:left-0 before:top-0 before:w-[3px] before:rounded-r-sm before:bg-weldoo-indigo"
          : "",
      ].join(" ")}
      href={`/contact-requests?request=${item.id}`}
    >
      <div className="flex h-[46px] w-[46px] shrink-0 items-center justify-center overflow-hidden rounded-full bg-torch-gradient-indigo text-base font-bold text-white">
        {profile?.avatar_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img alt="" className="h-full w-full object-cover" src={profile.avatar_url} />
        ) : (
          getInitial(name)
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="mb-torch-2 flex items-baseline justify-between gap-torch-8">
          <span
            className={[
              "min-w-0 truncate text-size-ui text-weldoo-ink",
              unread ? "font-bold" : "font-semibold",
            ].join(" ")}
          >
            {name}
          </span>
          <span className="shrink-0 text-size-badge text-weldoo-muted">
            {formatShortDate(item.created_at)}
          </span>
        </div>
        <p
          className={[
            "truncate text-size-meta leading-torch-1-4",
            unread ? "font-semibold text-weldoo-ink" : "text-weldoo-muted",
          ].join(" ")}
        >
          {mode === "incoming" ? item.message : `You: ${item.message}`}
        </p>
        <div className="mt-torch-8 flex items-center gap-torch-8">
          <span
            className={[
              "rounded-full px-torch-8 py-torch-2 text-size-badge font-bold uppercase tracking-[0.05em]",
              unread
                ? "bg-weldoo-indigo/[0.08] text-weldoo-indigo"
                : item.archived_at
                  ? "bg-weldoo-bg-strong text-weldoo-muted"
                  : "bg-emerald-50 text-emerald-700",
            ].join(" ")}
          >
            {state}
          </span>
        </div>
      </div>
      {unread ? (
        <span className="mt-torch-2 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full bg-weldoo-indigo text-size-badge font-bold text-white">
          1
        </span>
      ) : null}
    </Link>
  );
}

function EmptyConversationList() {
  return (
    <div className="flex min-h-[320px] flex-col items-center justify-center px-torch-24 text-center">
      <div className="mb-torch-12 flex h-12 w-12 items-center justify-center rounded-full bg-weldoo-bg-strong text-weldoo-muted">
        <div className="h-6 w-6">
          <MessageIcon />
        </div>
      </div>
      <h2 className="text-sm font-bold text-weldoo-ink">No contact requests yet</h2>
      <p className="mt-torch-4 max-w-[260px] text-sm leading-torch-1-4 text-weldoo-muted">
        Requests from profiles and Network cards will appear here.
      </p>
      <Link
        className="mt-torch-16 inline-flex h-9 items-center justify-center rounded-full bg-weldoo-indigo px-torch-16 text-size-meta font-bold text-white shadow-weldoo-sm transition hover:brightness-105"
        href="/network"
      >
        Browse Network
      </Link>
    </div>
  );
}

function EmptyConversationDetail() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-torch-12 px-torch-24 text-center text-weldoo-muted">
      <div className="h-[52px] w-[52px] opacity-20">
        <MessageIcon />
      </div>
      <p className="max-w-[220px] text-sm leading-torch-1-6">
        Select a contact request to review the message.
      </p>
    </div>
  );
}

function ConversationDetail({
  item,
  mode,
  showBackLink,
}: {
  item: ContactRequestListItem | undefined;
  mode: ConversationMode;
  showBackLink: boolean;
}) {
  if (!item) {
    return <EmptyConversationDetail />;
  }

  const profile = item.otherProfile;
  const name = profile?.display_name ?? "Weldoo member";
  const fromCurrentUser = mode === "outgoing";
  const senderName = fromCurrentUser ? "You" : name;
  const initial = getInitial(senderName);
  const requestState = getRequestState(item, mode);

  return (
    <>
      <div className="flex shrink-0 items-center gap-torch-12 border-b border-weldoo-border-light px-torch-16 py-torch-14 torch-wide:px-torch-20">
        {showBackLink ? (
          <Link
            className="inline-flex h-8 items-center justify-center rounded-full border border-weldoo-border-light px-torch-12 text-size-caption font-bold text-weldoo-slate transition hover:border-weldoo-indigo hover:text-weldoo-indigo torch-desktop:hidden"
            href="/contact-requests"
          >
            Back
          </Link>
        ) : null}
        <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-torch-gradient-indigo text-sm font-bold text-white">
          {profile?.avatar_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img alt="" className="h-full w-full object-cover" src={profile.avatar_url} />
          ) : (
            getInitial(name)
          )}
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-sm font-bold tracking-[-0.1px] text-weldoo-ink">
            {name}
          </h2>
          <p className="truncate text-xs text-weldoo-muted">
            {profile?.headline ?? "Weldoo contact request"}
          </p>
        </div>
        <Badge variant={requestState === "New" ? "info" : requestState === "Archived" ? "neutral" : "success"}>
          {requestState}
        </Badge>
        {item.otherProfileHref ? (
          <Link
            className="flex h-8 w-8 items-center justify-center rounded-full border-[1.5px] border-weldoo-border-light text-weldoo-muted transition hover:border-weldoo-indigo hover:text-weldoo-indigo"
            href={item.otherProfileHref}
            title="View profile"
          >
            <ProfileIcon />
          </Link>
        ) : null}
      </div>

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto bg-white px-torch-16 py-torch-20 torch-wide:px-torch-24">
        <div className="relative my-torch-16 text-center text-size-badge font-semibold uppercase tracking-[0.07em] text-weldoo-muted before:absolute before:left-0 before:right-0 before:top-1/2 before:h-px before:bg-weldoo-border-light">
          <span className="relative z-torch-raised bg-white px-torch-12">
            {formatShortDate(item.created_at)}
          </span>
        </div>
        <div className="mb-torch-20 flex items-start gap-torch-12">
          <div className="mt-torch-2 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-torch-gradient-indigo text-xs font-bold text-white">
            {initial}
          </div>
          <div className="min-w-0 flex-1">
            <div className="mb-torch-4 flex flex-wrap items-baseline gap-torch-8">
              <span className="text-size-ui font-bold text-weldoo-ink">
                {senderName}
              </span>
              <span className="text-xs font-normal text-weldoo-muted">
                · {formatFullDate(item.created_at)}
              </span>
            </div>
            <div className="rounded-torch-fab rounded-tl-sm bg-weldoo-bg-strong px-torch-16 py-torch-12 text-sm leading-torch-1-6 text-weldoo-ink">
              {item.message}
            </div>
          </div>
        </div>
        {mode === "incoming" ? (
          <ContactRequestActions
            archived={Boolean(item.archived_at)}
            contactRequestId={item.id}
            read={Boolean(item.read_at)}
          />
        ) : (
          <div className="mt-torch-16 rounded-torch-cta border border-weldoo-border-light bg-weldoo-bg-strong px-torch-16 py-torch-12 text-sm leading-torch-1-4 text-weldoo-muted">
            This request is waiting for the recipient to review it.
          </div>
        )}
      </div>

      <div className="flex shrink-0 items-end gap-torch-10 border-t border-weldoo-border-light px-torch-16 py-torch-14 torch-wide:px-torch-16">
        <textarea
          className="min-h-[72px] flex-1 resize-none rounded-torch-fab border-[1.5px] border-weldoo-border-light bg-weldoo-bg-strong px-torch-16 py-torch-10 text-size-ui leading-torch-1-4 text-weldoo-muted outline-none"
          disabled
          placeholder="Replies will be available with advanced chat."
          rows={3}
        />
        <button
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-torch-gradient-indigo opacity-50 shadow-torch-cta"
          disabled
          type="button"
        >
          <SendIcon />
        </button>
      </div>
    </>
  );
}

export default async function ContactRequestsPage({
  searchParams,
}: ContactRequestsPageProps) {
  const [params, { profile }, appShellAuth] = await Promise.all([
    searchParams,
    requireCompletedOnboarding(),
    getAppShellAuth(),
  ]);
  const supabase = await createSupabaseServerClient();
  const { incoming, outgoing } = await getContactRequestsForProfile(supabase, profile.id);
  const conversations: Conversation[] = [
    ...incoming.map((item) => ({ item, mode: "incoming" as const })),
    ...outgoing.map((item) => ({ item, mode: "outgoing" as const })),
  ].sort(
    (a, b) =>
      new Date(b.item.created_at).getTime() - new Date(a.item.created_at).getTime(),
  );
  const requestedConversation = conversations.find(
    (conversation) => conversation.item.id === params.request,
  );
  const selectedConversation = requestedConversation ?? conversations[0];
  const unreadCount = incoming.filter((item) => !item.read_at && !item.archived_at).length;
  const archivedCount = conversations.filter((conversation) =>
    Boolean(conversation.item.archived_at),
  ).length;

  return (
    <AppShell auth={appShellAuth}>
      <main className="mx-auto grid max-w-[1128px] grid-cols-1 items-start gap-torch-24 px-torch-16 pb-torch-24 pt-torch-24 torch-desktop:grid-cols-[225px_minmax(0,1fr)]">
        <aside className="hidden flex-col gap-torch-12 torch-desktop:sticky torch-desktop:top-20 torch-desktop:flex">
          <section className="overflow-hidden rounded-weldoo-md border border-weldoo-border-light bg-white shadow-weldoo-sm">
            <div className="h-16 bg-torch-gradient-ocean" />
            <div className="px-torch-16 pb-torch-16">
              <div className="-mt-torch-20 mb-torch-10 flex h-12 w-12 items-center justify-center rounded-weldoo-md bg-torch-gradient-indigo text-base font-bold text-white shadow-weldoo-sm">
                {getInitial(appShellAuth?.displayName ?? "W")}
              </div>
              <h2 className="mb-torch-2 truncate text-size-body font-bold tracking-[-0.01em] text-weldoo-ink">
                {appShellAuth?.displayName ?? "Weldoo member"}
              </h2>
              <p className="mb-torch-12 text-xs font-normal leading-torch-1-4 text-weldoo-slate">
                Review contact requests before advanced chat is implemented.
              </p>
              <div className="grid grid-cols-2 gap-torch-8 border-t border-weldoo-border-light pt-torch-12 text-center">
                <div>
                  <p className="text-base font-extrabold text-weldoo-ink">{unreadCount}</p>
                  <p className="text-size-badge font-semibold text-weldoo-muted">New</p>
                </div>
                <div>
                  <p className="text-base font-extrabold text-weldoo-ink">{archivedCount}</p>
                  <p className="text-size-badge font-semibold text-weldoo-muted">Archived</p>
                </div>
              </div>
            </div>
          </section>
        </aside>

        <section className="min-w-0">
          <div className="mb-torch-16 flex flex-wrap items-center justify-between gap-torch-12">
            <div>
              <h1 className="text-size-section-title font-extrabold tracking-[-0.3px] text-weldoo-ink">
                Messages
              </h1>
              <p className="mt-torch-4 text-sm text-weldoo-muted">
                Contact requests from profiles and Network.
              </p>
            </div>
            <Link
              className="inline-flex h-9 items-center justify-center rounded-full border-[1.5px] border-weldoo-border-light bg-white px-torch-16 text-size-meta font-bold text-weldoo-slate shadow-weldoo-sm transition hover:border-weldoo-indigo hover:text-weldoo-indigo"
              href="/network"
            >
              Browse Network
            </Link>
          </div>

          <div className="grid min-h-[calc(100vh-180px)] overflow-hidden rounded-torch-lg border border-weldoo-border-light bg-white shadow-weldoo-sm torch-desktop:h-[calc(100vh-160px)] torch-desktop:grid-cols-[340px_1fr]">
            <div
              className={[
                "min-h-0 flex-col overflow-hidden border-weldoo-border-light torch-desktop:flex torch-desktop:border-r",
                requestedConversation ? "hidden torch-desktop:flex" : "flex",
              ].join(" ")}
            >
              <div className="shrink-0 border-b border-weldoo-border-light bg-white px-torch-16 pb-torch-14 pt-torch-16 torch-wide:px-torch-16">
                <div className="mb-torch-12 flex items-center justify-between gap-torch-12">
                  <div>
                    <p className="text-size-meta font-bold uppercase tracking-[0.08em] text-weldoo-muted">
                      Inbox
                    </p>
                    <p className="text-sm font-semibold text-weldoo-ink">
                      {conversations.length} request{conversations.length === 1 ? "" : "s"}
                    </p>
                  </div>
                  {unreadCount ? (
                    <span className="rounded-full bg-weldoo-indigo px-torch-10 py-torch-4 text-size-badge font-bold text-white">
                      {unreadCount} new
                    </span>
                  ) : null}
                </div>
                <div className="flex h-9 items-center gap-torch-8 rounded-full border-[1.5px] border-transparent bg-weldoo-bg-strong px-torch-14 transition focus-within:border-weldoo-indigo focus-within:bg-white focus-within:shadow-torch-ring">
                  <SearchIcon />
                  <input
                    className="min-w-0 flex-1 bg-transparent text-size-meta text-weldoo-ink outline-none placeholder:text-torch-placeholder"
                    placeholder="Search messages..."
                    type="search"
                  />
                </div>
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto">
                {conversations.length ? (
                  conversations.map((conversation) => (
                    <MessageListItem
                      active={conversation.item.id === selectedConversation?.item.id}
                      item={conversation.item}
                      key={conversation.item.id}
                      mode={conversation.mode}
                    />
                  ))
                ) : (
                  <EmptyConversationList />
                )}
              </div>
            </div>
            <div
              className={[
                "min-h-0 flex-col overflow-hidden",
                requestedConversation ? "flex" : "hidden torch-desktop:flex",
              ].join(" ")}
            >
              <ConversationDetail
                item={selectedConversation?.item}
                mode={selectedConversation?.mode ?? "incoming"}
                showBackLink={Boolean(requestedConversation)}
              />
            </div>
          </div>
        </section>
      </main>
    </AppShell>
  );
}
