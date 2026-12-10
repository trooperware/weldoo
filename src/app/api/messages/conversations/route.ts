import {premiumResponse} from "@/lib/plans/freemium";
import { NextResponse } from "next/server";
import { getMessagesInbox, sendDirectMessage } from "@/lib/messages/queries";
import { directMessageSchema, MessageAccessError, messageErrorResponse, privateMessageHeaders, requireMessageActor } from "@/lib/messages/access";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET() {
  const denied=await premiumResponse(); if(denied)return denied;
  try {
    const supabase = await createSupabaseServerClient();
    const actor = await requireMessageActor(supabase);
    return NextResponse.json({ conversations: await getMessagesInbox(supabase, actor), status: "success" }, { headers: privateMessageHeaders });
  } catch (error) { return messageErrorResponse(error); }
}

export async function POST(request: Request) {
  const denied=await premiumResponse(); if(denied)return denied;
  try {
    const supabase = await createSupabaseServerClient();
    const actor = await requireMessageActor(supabase);
    const body = directMessageSchema.safeParse(await request.json().catch(() => null));
    if (!body.success || body.data.recipientProfileId === actor) throw new MessageAccessError("Choose another member and write a message of 1–4000 characters.", 400);
    const result = await sendDirectMessage(supabase, body.data.recipientProfileId, body.data.message, actor);
    return NextResponse.json({ ...result, message: "Message sent.", status: "success" }, { headers: privateMessageHeaders });
  } catch (error) { return messageErrorResponse(error); }
}
