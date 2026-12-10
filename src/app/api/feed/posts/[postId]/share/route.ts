import {premiumResponse} from "@/lib/plans/freemium";
import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { MessageAccessError, messageErrorResponse, privateMessageHeaders, requireMessageActor, requireMessageRecipient } from "@/lib/messages/access";
import { sendDirectMessage } from "@/lib/messages/queries";
import { sharedPostMessage } from "@/lib/messages/shared-post";
import { loadSharedPostPreviews } from "@/lib/messages/shared-post-preview";

type Context = { params: Promise<{ postId: string }> };
async function context(ctx: Context) {
  const { postId } = await ctx.params;
  if (!z.uuid().safeParse(postId).success) throw new MessageAccessError("Invalid post.", 400);
  const supabase = await createSupabaseServerClient();
  const actor = await requireMessageActor(supabase);
  const post = (await loadSharedPostPreviews(supabase, [postId])).get(postId);
  if (!post) throw new MessageAccessError("This post is no longer available.", 404);
  return { supabase, actor, post, postId };
}
export async function GET(_request: Request, ctx: Context) {
  try { const { post } = await context(ctx); return NextResponse.json({ post, status: "success" }, { headers: privateMessageHeaders }); }
  catch (error) { return messageErrorResponse(error); }
}
export async function POST(request: Request, ctx: Context) {
  const denied=await premiumResponse(); if(denied)return denied;
  try {
    const { supabase, actor, postId } = await context(ctx);
    const parsed = z.object({ recipients: z.array(z.uuid()).min(1).max(8).refine((ids) => new Set(ids).size === ids.length) }).safeParse(await request.json().catch(() => null));
    if (!parsed.success) throw new MessageAccessError("Select between 1 and 8 different contacts.", 400);
    // Validate all targets before sending; sendDirectMessage rechecks each at delivery.
    for (const recipient of parsed.data.recipients) await requireMessageRecipient(supabase, actor, recipient);
    const results: { recipientId: string; state: "sent" | "not_sent" | "unconfirmed"; conversationId?: string }[] = [];
    let stopped = false;
    for (const recipient of parsed.data.recipients) {
      if (stopped) { results.push({ recipientId: recipient, state: "not_sent" }); continue; }
      try {
        const sent = await sendDirectMessage(supabase, recipient, sharedPostMessage(postId), actor);
        results.push({ recipientId: recipient, state: "sent", conversationId: sent.conversationId });
      } catch (error) {
        results.push({ recipientId: recipient, state: error instanceof MessageAccessError && error.status === 403 ? "not_sent" : "unconfirmed" });
        stopped = true; // Never automatically retry an uncertain delivery.
      }
    }
    return NextResponse.json({ results, status: "success" }, { headers: privateMessageHeaders });
  } catch (error) { return messageErrorResponse(error); }
}
