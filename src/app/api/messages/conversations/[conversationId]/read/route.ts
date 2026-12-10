import {premiumResponse} from "@/lib/plans/freemium";
import { NextResponse } from "next/server";
import { markConversationRead } from "@/lib/messages/queries";
import { messageIdSchema, MessageAccessError, messageErrorResponse, privateMessageHeaders, requireDirectConversation, requireMessageActor } from "@/lib/messages/access";
import { createSupabaseServerClient } from "@/lib/supabase/server";

type RouteContext = { params: Promise<{ conversationId: string }> };
export async function PATCH(_request: Request, context: RouteContext) {
  const denied=await premiumResponse(); if(denied)return denied;
  try {
    const supabase = await createSupabaseServerClient();
    const actor = await requireMessageActor(supabase);
    const { conversationId } = await context.params;
    if (!messageIdSchema.safeParse(conversationId).success) throw new MessageAccessError("Choose a valid conversation.", 400);
    await requireDirectConversation(supabase, actor, conversationId);
    await markConversationRead(supabase, conversationId, actor);
    return NextResponse.json({ message: "Conversation marked as read.", status: "success" }, { headers: privateMessageHeaders });
  } catch (error) { return messageErrorResponse(error); }
}
