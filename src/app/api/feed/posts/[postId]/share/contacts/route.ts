import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { MessageAccessError, messageErrorResponse, privateMessageHeaders, requireMessageActor } from "@/lib/messages/access";
import { acceptedMembersPage } from "@/lib/network/accepted-members";
export async function GET(request: Request) {
  try {
    const params = new URL(request.url).searchParams;
    const query = params.get("q") ?? "";
    const page = z.coerce.number().int().min(1).max(1000).safeParse(params.get("page") ?? 1);
    if (query.length > 80 || !page.success) throw new MessageAccessError("Invalid contact search.", 400);
    const supabase = await createSupabaseServerClient();
    const actor = await requireMessageActor(supabase);
    const result = await acceptedMembersPage(supabase, actor, page.data, 20, query);
    return NextResponse.json({ ...result, status: "success" }, { headers: privateMessageHeaders });
  } catch (error) { return messageErrorResponse(error); }
}
