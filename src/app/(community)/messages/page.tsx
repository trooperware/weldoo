import {currentFreemium} from "@/lib/plans/freemium";
import {PremiumFeature} from "@/components/plans/freemium";
import {messagePreferencesEnabled} from "@/lib/messages/preferences";
import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { MessagesInbox } from "@/components/messages/messages-inbox";
import { readWithVerifiedUser } from "@/lib/auth/verified-read";
import { getAppShellIdentity, getCurrentUser } from "@/lib/auth/session";
import { getMessagesInbox } from "@/lib/messages/queries";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { MessageAccessError } from "@/lib/messages/access";
import { resolveMessageEntry, type MessageEntry } from "@/lib/messages/entry";

export const metadata: Metadata = {
  description: "Read and send Weldoo messages.",
  title: "Messages | Weldoo",
};

type MessagesPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function MessagesPage({ searchParams }: MessagesPageProps) {
  if(await currentFreemium())return <PremiumFeature/>;
  const supabase = await createSupabaseServerClient();
  // Start RLS-protected reads alongside shell identity; verify the live user before rendering.
  const inboxPromise = readWithVerifiedUser(supabase, id => getMessagesInbox(supabase, id), getCurrentUser)
    .then(result => ({ result, error: null as unknown }), error => ({ result: null, error }));
  const [auth, resolvedSearchParams] = await Promise.all([
    getAppShellIdentity(),
    searchParams,
  ]);
  if (!auth) redirect("/auth/sign-in?redirectTo=%2Fmessages");
  if (!auth.onboardingCompleted) redirect("/onboarding");
  const profile = { id: auth.profileId, avatar_url: auth.avatarUrl, display_name: auth.displayName, headline: auth.headline, profile_type: auth.profileType };
  let loadError: string | null = null;
  let conversations: Awaited<ReturnType<typeof getMessagesInbox>> = [];
  let entry: MessageEntry = { conversationId: null, recipient: null, error: null };

  try {
    // Identity already verifies the live user and reads the current profile in this request.
    if (auth.status !== "active" || !["professional", "company", "training_provider"].includes(auth.profileType ?? "")) throw new MessageAccessError("An active, complete member profile is required.", 403);
    const actor = auth.profileId;
    const inbox = await inboxPromise;
    if (inbox.error) throw inbox.error;
    if (!inbox.result || inbox.result.user.id !== actor) throw new MessageAccessError("Sign in to continue.", 401);
    conversations = inbox.result.data;
    try { entry = await resolveMessageEntry(supabase, actor, resolvedSearchParams, conversations); }
    catch (error) { entry.error = error instanceof MessageAccessError ? error.message : "Could not verify this connection. Please try again."; }
  } catch (error) {
    loadError =
      error instanceof MessageAccessError ? error.message : "Unable to load messages right now. Please try again.";
  }

  // Give an existing thread its durable URL. After disconnecting, reloading an
  // already open conversation still reads its history under participant RLS.
  if (entry.conversationId && typeof resolvedSearchParams.recipient === "string") redirect(`/messages?conversation=${entry.conversationId}`);

  const openMostRecent = !loadError && !entry.error && !entry.recipient &&
    resolvedSearchParams.conversation === undefined &&
    resolvedSearchParams.view !== "inbox";
  const initialConversationId = entry.conversationId ??
    (openMostRecent ? conversations[0]?.id ?? null : null);

  return (
    <>
      <MessagesInbox preferencesEnabled={messagePreferencesEnabled()}
        conversations={conversations}
        currentProfile={{
          publicProfileHref:auth?.publicProfileHref,
          location:auth?.location,
          avatarUrl: auth?.avatarUrl ?? profile.avatar_url,
          displayName: auth?.displayName ?? profile.display_name ?? "Weldoo member",
          headline: auth?.headline ?? profile.headline,
          profileType: profile.profile_type,
        }}
        currentProfileId={profile.id}
        autoOpened={openMostRecent}
        initialConversationId={initialConversationId}
        initialRecipient={entry.recipient}
        entryError={entry.error}
        key={`${JSON.stringify(resolvedSearchParams)}:${conversations.map((conversation) => conversation.id).join(",")}`}
        loadError={loadError}
      />
    </>
  );
}
