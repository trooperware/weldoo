import { NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { acceptedMember } from "@/lib/network/accepted-members";
import type { Database } from "@/types/database";

export class MessageAccessError extends Error {
  constructor(message: string, public readonly status: number) { super(message); }
}
export const messageSchema = z.object({ message: z.string().trim().min(1).max(4000) });
export const directMessageSchema = messageSchema.extend({ recipientProfileId: z.uuid() });
export const messageIdSchema = z.uuid();
export const privateMessageHeaders = { "Cache-Control": "private, no-store" };

export function messageErrorResponse(error: unknown) {
  return NextResponse.json({ status: "error", message: error instanceof MessageAccessError ? error.message : "Could not load or update messages. Please try again." }, { status: error instanceof MessageAccessError ? error.status : 503, headers: privateMessageHeaders });
}

export async function requireMessageActor(supabase: SupabaseClient<Database>) {
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) throw new MessageAccessError("Sign in to continue with messages.", 401);
  const { data, error } = await supabase.from("profiles").select("id, profile_type")
    .eq("id", user.id).eq("status", "active").eq("onboarding_completed", true).maybeSingle();
  if (error) throw new MessageAccessError("Could not verify your profile. Try again.", 503);
  if (!data || !["professional", "company", "training_provider"].includes((data as { profile_type: string }).profile_type)) throw new MessageAccessError("An active, complete member profile is required.", 403);
  return user.id;
}

export async function requireMessageRecipient(supabase: SupabaseClient<Database>, actor: string, recipient: string) {
  const member = await acceptedMember(supabase, actor, recipient);
  if (!member) throw new MessageAccessError("Messaging requires an accepted connection with an available member. Refresh to check the connection.", 403);
  return member;
}

export async function requireDirectConversation(supabase: SupabaseClient<Database>, actor: string, conversationId: string) {
  const { data, error } = await supabase.from("message_conversation_participants").select("profile_id")
    .eq("conversation_id", conversationId);
  if (error) throw new MessageAccessError("Could not verify this conversation. Try again.", 503);
  const participants = (data ?? []) as { profile_id: string }[];
  if (participants.length !== 2 || !participants.some((p) => p.profile_id === actor)) throw new MessageAccessError("This conversation is not available.", 404);
  return participants.find((p) => p.profile_id !== actor)!.profile_id;
}
