import {requestZone} from '@/lib/time/request-zone';
import {premiumResponse} from "@/lib/plans/freemium";
import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { MessageAccessError, messageErrorResponse, privateMessageHeaders, requireMessageActor, requireMessageRecipient } from "@/lib/messages/access";
import { sendDirectMessage } from "@/lib/messages/queries";
import { acceptedMembersPage } from "@/lib/network/accepted-members";
import { getEventDatePresentation } from "@/lib/events/presentation";
import type { Tables } from "@/types/database";
type Context={params:Promise<{courseEventId:string}>};
async function context(request:Request,ctx:Context){
  const {courseEventId}=await ctx.params;
  if(!z.uuid().safeParse(courseEventId).success)throw new MessageAccessError('Invalid event.',400);
  const supabase=await createSupabaseServerClient(),actor=await requireMessageActor(supabase);
  const expected=request.headers.get('X-Weldoo-Viewer');
  if(expected&&expected!==actor)throw new MessageAccessError('Your session changed. Reload before sending.',409);
  const {data,error}=await supabase.from('course_events').select('id, title, location, starts_at, ends_at').eq('id',courseEventId).eq('type','sector_event').eq('status','published').maybeSingle();
  if(error)throw new MessageAccessError('Could not verify this event. Please try again.',503);
  if(!data)throw new MessageAccessError('This event is no longer available.',404);
  return {supabase,actor,event:data as Pick<Tables<'course_events'>,'id'|'title'|'location'|'starts_at'|'ends_at'>};
}
export async function GET(request:Request,ctx:Context){
  try{
    const params=new URL(request.url).searchParams,query=params.get('q')??'',page=z.coerce.number().int().min(1).max(1000).safeParse(params.get('page')??1);
    if(params.getAll('q').length>1||params.getAll('page').length>1||query.length>80||!page.success)throw new MessageAccessError('Invalid contact search.',400);
    const {supabase,actor}=await context(request,ctx);
    return NextResponse.json({status:'success',...await acceptedMembersPage(supabase,actor,page.data,20,query)},{headers:privateMessageHeaders});
  }catch(error){return messageErrorResponse(error);}
}
export async function POST(request:Request,ctx:Context){
  const denied=await premiumResponse(); if(denied)return denied;
  try{
    const parsed=z.strictObject({recipients:z.array(z.uuid()).min(1).max(8).refine(ids=>new Set(ids).size===ids.length)}).safeParse(await request.json().catch(()=>null));
    if(!parsed.success)throw new MessageAccessError('Select between 1 and 8 different contacts.',400);
    const {supabase,actor,event}=await context(request,ctx);
    for(const recipient of parsed.data.recipients)await requireMessageRecipient(supabase,actor,recipient);
    const message='📅 '+event.title+(event.starts_at?' · '+getEventDatePresentation(event.starts_at,event.ends_at,await requestZone()).label:'')+(event.location?' · '+event.location:'');
    const results:{recipientId:string;state:'sent'|'not_sent'|'unconfirmed';conversationId?:string}[]=[];
    let stopped=false;
    for(const recipient of parsed.data.recipients){
      if(stopped){results.push({recipientId:recipient,state:'not_sent'});continue;}
      try{const sent=await sendDirectMessage(supabase,recipient,message,actor);results.push({recipientId:recipient,state:'sent',conversationId:sent.conversationId});}
      catch(error){results.push({recipientId:recipient,state:error instanceof MessageAccessError&&error.status===403?'not_sent':'unconfirmed'});stopped=true;}
    }
    return NextResponse.json({status:'success',results},{headers:privateMessageHeaders});
  }catch(error){return messageErrorResponse(error);}
}
