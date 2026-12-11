import { featureEnabled } from "@/lib/features";
import { messagePreferencesEnabled, messagesAfterDeletion } from "./preferences";
import type { SupabaseClient } from "@supabase/supabase-js";

import { acceptedMembersPage, acceptedTargetIds, loadMemberIdentities } from "@/lib/network/accepted-members";
import { MessageAccessError, requireDirectConversation, requireMessageRecipient } from "@/lib/messages/access";

import type { Database, Tables, TablesInsert } from "@/types/database";

import { sharedPostId } from "@/lib/messages/shared-post";
import { loadSharedPostPreviews } from "@/lib/messages/shared-post-preview";
import type { RepostOriginal } from "@/components/feed/post-repost";

type MessageConversationRow = Tables<"message_conversations">;
type MessageParticipantRow = Tables<"message_conversation_participants">;
type MessageRow = Tables<"messages">;
type ProfileRow = Tables<"profiles">;

export type MessageProfileSummary = Pick<
  ProfileRow,
  "avatar_url" | "display_name" | "headline" | "id" | "profile_type"
> & { href: string | null };

export type MessageItem = Pick<
  MessageRow,
  "body" | "conversation_id" | "created_at" | "deleted_at" | "id" | "sender_profile_id"
> & { sharedPost?: RepostOriginal | null };

export type MessageConversationListItem = Pick<
  MessageConversationRow,
  "created_at" | "id" | "last_message_at" | "updated_at"
> & {
  starred?: boolean;
  canReply: boolean;
  archivedAt: string | null;
  lastMessage: MessageItem | null;
  lastReadAt: string | null;
  messages: MessageItem[];
  otherParticipant: MessageProfileSummary | null;
  participants: MessageProfileSummary[];
  unreadCount: number;
};

export type MessageRecipientSuggestion = MessageProfileSummary & {
  href: string | null;
};

function getUnreadCount(messages: MessageItem[], currentProfileId: string, lastReadAt: string | null) {
  const lastReadTime = lastReadAt ? new Date(lastReadAt).getTime() : 0;

  return messages.filter((message) => {
    if (message.sender_profile_id === currentProfileId) return false;
    if (message.deleted_at) return false;
    return new Date(message.created_at).getTime() > lastReadTime;
  }).length;
}

async function loadProfileMap(
  supabase: SupabaseClient<Database>,
  profileIds: string[],
) {
  return loadMemberIdentities(supabase, profileIds);
}

export async function getMessagesInbox(
  supabase: SupabaseClient<Database>,
  currentProfileId: string,
) {
  const { data: currentParticipantRows, error: participantError } = await supabase
    .from("message_conversation_participants")
    .select("id, conversation_id, profile_id, last_read_at, archived_at, created_at" + (messagePreferencesEnabled() ? ", starred, inbox_deleted_at" : ""))
    .eq("profile_id", currentProfileId)
    .order("created_at", { ascending: false });

  if (participantError) throw new Error(participantError.message);

  const currentParticipants = (currentParticipantRows ?? []) as (MessageParticipantRow & {starred?:boolean;inbox_deleted_at?:string|null})[];
  const conversationIds = currentParticipants.map((participant) => participant.conversation_id);

  if (!conversationIds.length) {
    return [];
  }

  const [conversationsResult, allParticipantsResult, messagesResult] = await Promise.all([
    supabase
      .from("message_conversations")
      .select("id, created_by_profile_id, last_message_at, created_at, updated_at")
      .in("id", conversationIds)
      .order("last_message_at", { ascending: false, nullsFirst: false })
      .order("created_at", { ascending: false }),
    supabase
      .from("message_conversation_participants")
      .select("id, conversation_id, profile_id, last_read_at, archived_at, created_at")
      .in("conversation_id", conversationIds),
    supabase
      .from("messages")
      .select("id, conversation_id, sender_profile_id, body, created_at, deleted_at")
      .in("conversation_id", conversationIds)
      .is("deleted_at", null)
      .order("created_at", { ascending: true }),
  ]);

  if (conversationsResult.error) throw new Error(conversationsResult.error.message);
  if (allParticipantsResult.error) throw new Error(allParticipantsResult.error.message);
  if (messagesResult.error) throw new Error(messagesResult.error.message);

  const conversations = (conversationsResult.data ?? []) as MessageConversationRow[];
  const allParticipants = (allParticipantsResult.data ?? []) as MessageParticipantRow[];
  const messages = (messagesResult.data ?? []) as MessageItem[];
  const [shared, profileMap, acceptedIds, inquiryResult] = await Promise.all([
    loadSharedPostPreviews(supabase, messages.filter(message => !message.deleted_at).flatMap(message => { const id = sharedPostId(message.body); return id ? [id] : []; })),
    loadProfileMap(supabase, allParticipants.map(participant => participant.profile_id)),
    acceptedTargetIds(supabase, currentProfileId, allParticipants.map(p => p.profile_id)),
    featureEnabled("MARKETPLACE_V23")
      ? supabase.from('marketplace_inquiries').select('conversation_id').in('conversation_id', conversationIds)
      : Promise.resolve({data: [], error: null}),
  ]);
  if (inquiryResult.error) throw inquiryResult.error;
  const inquiryIds = new Set(((inquiryResult.data ?? []) as {conversation_id:string}[]).map(row => row.conversation_id));
  for (const message of messages) { const id = sharedPostId(message.body); if (id && !message.deleted_at) message.sharedPost = shared.get(id) ?? null; }
  const currentParticipantByConversationId = new Map(currentParticipants.map(participant => [participant.conversation_id, participant]));
  return conversations.map<MessageConversationListItem>((conversation) => {
    const participants = allParticipants
      .filter((participant) => participant.conversation_id === conversation.id)
      .map((participant) => profileMap.get(participant.profile_id))
      .filter((profile): profile is NonNullable<typeof profile> => Boolean(profile));
    const currentParticipant = currentParticipantByConversationId.get(conversation.id);
    const threadMessages = messagesAfterDeletion(messages.filter(
      (message) => message.conversation_id === conversation.id,
    ), currentParticipant?.inbox_deleted_at);

    const rawParticipants = allParticipants.filter((p) => p.conversation_id === conversation.id);
    const peerId = rawParticipants.find((p) => p.profile_id !== currentProfileId)?.profile_id;
    const peer = peerId ? profileMap.get(peerId) ?? null : null;
    return {
      starred: currentParticipant?.starred ?? false,
      canReply: rawParticipants.length === 2 && Boolean(peer && (acceptedIds.has(peer.id) || inquiryIds.has(conversation.id))),
      created_at: conversation.created_at,
      id: conversation.id,
      last_message_at: conversation.last_message_at,
      updated_at: conversation.updated_at,
      archivedAt: currentParticipant?.archived_at ?? null,
      lastMessage: threadMessages.at(-1) ?? null,
      lastReadAt: currentParticipant?.last_read_at ?? null,
      messages: threadMessages,
      otherParticipant: peer,
      participants,
      unreadCount: getUnreadCount(
        threadMessages,
        currentProfileId,
        currentParticipant?.last_read_at ?? null,
      ),
    };
  }).filter(conversation => !currentParticipantByConversationId.get(conversation.id)?.inbox_deleted_at || conversation.messages.length > 0);
}

export async function getUnreadMessageCount(
  supabase: SupabaseClient<Database>,
  currentProfileId?: string | null,
) {
  if (!currentProfileId) return 0;

  const countResult = await supabase.rpc("get_unread_message_count" as never, {
    target_profile_id: currentProfileId,
  } as never);

  if (!countResult.error) {
    return Number(countResult.data ?? 0);
  }

  const isMissingCountRpc =
    countResult.error.code === "PGRST202" ||
    Boolean(
      countResult.error.message?.includes("schema cache") &&
        countResult.error.message.includes("get_unread_message_count"),
    );

  if (!isMissingCountRpc) throw new Error(countResult.error.message);

  const { data: participantRows, error: participantError } = await supabase
    .from("message_conversation_participants")
    .select("conversation_id, last_read_at")
    .eq("profile_id", currentProfileId);

  if (participantError) throw new Error(participantError.message);

  const participants = (participantRows ?? []) as Pick<
    MessageParticipantRow,
    "conversation_id" | "last_read_at"
  >[];
  const conversationIds = participants.map((participant) => participant.conversation_id);

  if (!conversationIds.length) return 0;

  const { data: messages, error: messagesError } = await supabase
    .from("messages")
    .select("id, conversation_id, sender_profile_id, body, created_at, deleted_at")
    .in("conversation_id", conversationIds)
    .neq("sender_profile_id", currentProfileId)
    .is("deleted_at", null);

  if (messagesError) throw new Error(messagesError.message);

  const lastReadByConversationId = new Map(
    participants.map((participant) => [
      participant.conversation_id,
      participant.last_read_at,
    ]),
  );

  return ((messages ?? []) as MessageItem[]).filter((message) => {
    const lastReadAt = lastReadByConversationId.get(message.conversation_id);
    const lastReadTime = lastReadAt ? new Date(lastReadAt).getTime() : 0;

    return new Date(message.created_at).getTime() > lastReadTime;
  }).length;
}

export async function searchMessageRecipients(
  supabase: SupabaseClient<Database>,
  currentProfileId: string,
  query = "",
) {
  const { members } = await acceptedMembersPage(supabase, currentProfileId, 1, 8, query.trim().slice(0, 80));
  return members.map<MessageRecipientSuggestion>((profile) => ({ ...profile }));
}

export async function sendDirectMessage(
  supabase: SupabaseClient<Database>,
  recipientProfileId: string,
  body: string,
  senderProfileId: string,
) {
  await requireMessageRecipient(supabase, senderProfileId, recipientProfileId);
  const normalizedBody = body.trim();

  if (normalizedBody.length < 1 || normalizedBody.length > 4000) {
    throw new Error("Message must be between 1 and 4000 characters.");
  }

  const { data, error } = await supabase
    .rpc("send_direct_message" as never, {
      message_body: normalizedBody,
      recipient_profile_id: recipientProfileId,
    } as never)
    .single();

  if (error) throw new MessageAccessError(error.code === "42501" ? "This connection is no longer available for messaging. Refresh to check its status." : "Could not confirm the message. Check the conversation before trying again.", error.code === "42501" ? 403 : 503);

  const row = data as {
    body: string;
    conversation_id: string;
    created_at: string;
    deleted_at: string | null;
    message_id: string;
    sender_profile_id: string;
  };

  return {
    conversationId: row.conversation_id,
    sentMessage: {
      body: row.body,
      conversation_id: row.conversation_id,
      created_at: row.created_at,
      deleted_at: row.deleted_at,
      id: row.message_id,
      sender_profile_id: row.sender_profile_id,
    } satisfies MessageItem,
  };
}

export async function sendMessage(
  supabase: SupabaseClient<Database>,
  conversationId: string,
  senderProfileId: string,
  body: string,
) {
  const recipient = await requireDirectConversation(supabase, senderProfileId, conversationId);
  let inquiry=false;
  if(featureEnabled("MARKETPLACE_V23")) {
    const {data,error}=await supabase.from('marketplace_inquiries').select('conversation_id').eq('conversation_id',conversationId).maybeSingle();
    if(error)throw error; inquiry=Boolean(data);
  }
  if(!inquiry) await requireMessageRecipient(supabase, senderProfileId, recipient);
  const normalizedBody = body.trim();

  if (normalizedBody.length < 1 || normalizedBody.length > 4000) {
    throw new Error("Message must be between 1 and 4000 characters.");
  }

  const { data, error } = await supabase
    .from("messages")
    .insert([
      {
        body: normalizedBody,
        conversation_id: conversationId,
        sender_profile_id: senderProfileId,
      } satisfies TablesInsert<"messages">,
    ] as never)
    .select("id, conversation_id, sender_profile_id, body, created_at, deleted_at")
    .single();

  if (error) throw new MessageAccessError(error.code === "42501" ? "Messaging is no longer available for this connection. Refresh to check its status." : "Could not confirm delivery. Refresh the conversation before trying again.", error.code === "42501" ? 403 : 503);

  // The insert is already committed. A read-marker failure must not report a
  // failed send and encourage a duplicate retry. The inbox retries read marking.
  try { await markConversationRead(supabase, conversationId, senderProfileId); } catch {}

  return data as MessageItem;
}

export async function markConversationRead(
  supabase: SupabaseClient<Database>,
  conversationId: string,
  profileId: string,
) {
  const { data, error } = await supabase
    .from("message_conversation_participants")
    .update({ last_read_at: new Date().toISOString() } as never)
    .eq("conversation_id", conversationId)
    .eq("profile_id", profileId).select("id").maybeSingle();

  if (error) throw new MessageAccessError("Could not mark the conversation as read.", 503);
  if (!data) throw new MessageAccessError("This conversation is not available.", 404);
}
