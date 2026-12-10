import {premiumResponse} from "@/lib/plans/freemium";
import { NextResponse } from "next/server";
import { searchMessageRecipients } from "@/lib/messages/queries";
import { MessageAccessError, messageErrorResponse, privateMessageHeaders, requireMessageActor } from "@/lib/messages/access";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const denied=await premiumResponse(); if(denied)return denied;
  try {
    const supabase = await createSupabaseServerClient();
    const actor = await requireMessageActor(supabase);
    const params = new URL(request.url).searchParams;
    const query = params.get("q") ?? "";
    if (query.length > 80 || params.getAll("q").length > 1) throw new MessageAccessError("Use a search of up to 80 characters.", 400);
    return NextResponse.json({ recipients: await searchMessageRecipients(supabase, actor, query), status: "success" }, { headers: privateMessageHeaders });
  } catch (error) { return messageErrorResponse(error); }
}
