import {premiumResponse} from "@/lib/plans/freemium";
import { NextResponse } from "next/server";
import { sendMessage } from "@/lib/messages/queries";
import { messageSchema, messageIdSchema, MessageAccessError, messageErrorResponse, privateMessageHeaders, requireMessageActor } from "@/lib/messages/access";
import { createSupabaseServerClient } from "@/lib/supabase/server";

type RouteContext = { params: Promise<{ conversationId: string }> };
export async function POST(request: Request, context: RouteContext) {
  const denied=await premiumResponse(); if(denied)return denied;
  try {
    const supabase = await createSupabaseServerClient();
    const actor = await requireMessageActor(supabase);
    const { conversationId } = await context.params;
    const body = messageSchema.safeParse(await request.json().catch(() => null));
    if (!body.success || !messageIdSchema.safeParse(conversationId).success) throw new MessageAccessError("Choose a valid conversation and write a message of 1–4000 characters.", 400);
    const sentMessage = await sendMessage(supabase, conversationId, actor, body.data.message);
    return NextResponse.json({ sentMessage, message: "Message sent.", status: "success" }, { headers: privateMessageHeaders });
  } catch (error) { return messageErrorResponse(error); }
}
