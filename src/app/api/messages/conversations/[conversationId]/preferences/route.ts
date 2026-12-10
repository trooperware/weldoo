import {premiumResponse} from "@/lib/plans/freemium";
import { isSameOrigin } from "@/lib/request-origin";
import {NextResponse} from 'next/server';
import {z} from 'zod';
import {createSupabaseServerClient} from '@/lib/supabase/server';
import {messagePreferencesEnabled} from '@/lib/messages/preferences';
import {messageIdSchema,MessageAccessError,messageErrorResponse,privateMessageHeaders,requireMessageActor,requireDirectConversation} from '@/lib/messages/access';
const schema=z.discriminatedUnion('action',[z.object({action:z.literal('star'),enabled:z.boolean()}).strict(),z.object({action:z.literal('delete')}).strict()]);
export async function PATCH(request:Request,{params}:{params:Promise<{conversationId:string}>}){
  const denied=await premiumResponse(); if(denied)return denied;try{
 if(!messagePreferencesEnabled())throw new MessageAccessError('Conversation preferences are not available yet.',409);
 if(!isSameOrigin(request))throw new MessageAccessError('Invalid origin.',403);
 const {conversationId}=await params,body=schema.safeParse(await request.json().catch(()=>null));
 if(!messageIdSchema.safeParse(conversationId).success||!body.success)throw new MessageAccessError('Invalid conversation preference.',400);
 const db=await createSupabaseServerClient(),actor=await requireMessageActor(db);await requireDirectConversation(db,actor,conversationId);
 const {error}=await db.rpc('set_conversation_preference_v23' as never,{target_conversation:conversationId,preference:body.data.action,enabled:body.data.action==='star'?body.data.enabled:false} as never);if(error)throw error;
 return NextResponse.json({status:'success'},{headers:privateMessageHeaders});
 }catch(error){return messageErrorResponse(error);}}
