import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import type { MessageConversationListItem, MessageRecipientSuggestion } from "@/lib/messages/queries";
import { messageIdSchema, requireMessageRecipient } from "@/lib/messages/access";

export type MessageEntry = { conversationId: string | null; recipient: MessageRecipientSuggestion | null; error: string | null };

export async function resolveMessageEntry(supabase: SupabaseClient<Database>, actor: string, params: Record<string, string | string[] | undefined>, conversations: MessageConversationListItem[]): Promise<MessageEntry> {
  const empty: MessageEntry = { conversationId: null, recipient: null, error: null };
  const { conversation, recipient } = params;
  if (conversation === undefined && recipient === undefined) return empty;
  if (conversation !== undefined && recipient !== undefined || !messageIdSchema.safeParse(conversation ?? recipient).success) return { ...empty, error: "This message link is not valid. Choose a conversation or start a new message." };
  if (conversation) return conversations.some((c) => c.id === conversation) ? { ...empty, conversationId: conversation as string } : { ...empty, error: "This conversation is not available to your account." };
  const member = await requireMessageRecipient(supabase, actor, recipient as string);
  const existing = conversations.filter((c) => c.canReply && c.participants.length === 2 && c.participants.some((p) => p.id === member.id))
    .sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id))[0];
  return existing ? { ...empty, conversationId: existing.id } : { ...empty, recipient: member };
}
