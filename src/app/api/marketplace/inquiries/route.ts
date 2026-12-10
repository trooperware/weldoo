import {premiumResponse} from "@/lib/plans/freemium";
import { isSameOrigin } from "@/lib/request-origin";
import { z } from 'zod';
import { marketplaceActor } from '@/lib/marketplace/server';
import { messageErrorResponse, MessageAccessError } from '@/lib/messages/access';
export async function POST(request: Request) {
  const denied=await premiumResponse(); if(denied)return denied;
    try {
        if (!isSameOrigin(request))
            throw new MessageAccessError('Invalid origin.', 403);
        const { db } = await marketplaceActor();
        const input = z.object({ product: z.uuid(), message: z.string().trim().min(1).max(4000), request: z.uuid() }).safeParse(await request.json().catch(() => null));
        if (!input.success)
            throw new MessageAccessError('Write a message of 1–4000 characters.', 400);
        const { data, error } = await db.rpc('send_marketplace_inquiry', { product: input.data.product, message_body: input.data.message, request: input.data.request } as never);
        if (error)
            throw new MessageAccessError('Could not send your inquiry. Please retry.', 503);
        return Response.json({ conversationId: data });
    }
    catch (e) {
        return messageErrorResponse(e);
    }
}
