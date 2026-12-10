import {premiumResponse} from "@/lib/plans/freemium";
import { NextResponse } from "next/server";
import { z } from "zod";
import { academyActionFailure, AcademyActionError, requireAcademyAction } from "@/lib/academy/action-access";
import { publishNotificationEvent } from "@/lib/notifications/events";

type Context = { params: Promise<{ courseEventId: string }> };
const interestSchema=z.strictObject({note:z.string().trim().max(1000,"Your note must be 1,000 characters or fewer.").optional()});
export async function POST(request: Request, context: Context) {
  const denied=await premiumResponse(); if(denied)return denied;
  try {
    const {courseEventId}=await context.params;
    const {supabase,user,target}=await requireAcademyAction(request,courseEventId,true);
    const parsed=interestSchema.safeParse(await request.json().catch(()=>null));
    if(!parsed.success) throw new AcademyActionError(400,"Use a note of up to 1,000 characters.");
    const note=parsed.data.note||null;
    // The unique (event, profile) constraint makes retries idempotent, including races.
    const {error}=await supabase.from("course_event_interests").insert([{course_event_id:courseEventId,profile_id:user.id,note}] as never[]);
    if(error && error.code!=="23505") throw new AcademyActionError(error.code==="42501"?409:503,error.code==="42501"?"This item may no longer be available. Reload this page.":"Could not record your interest. Please try again.");
    if(!error && target?.created_by_profile_id && target.created_by_profile_id!==user.id) await publishNotificationEvent({actorProfileId:user.id,body:note,recipientProfileId:target.created_by_profile_id,subject:target.title,targetPath:"/training-provider/academy/interests",type:"course_event_interest"});
    return NextResponse.json({message:"Interest recorded. This does not confirm registration.",interested:true,status:"success"});
  } catch(error) { return academyActionFailure(error); }
}
export async function DELETE(request: Request, context: Context) {
  const denied=await premiumResponse(); if(denied)return denied;
  try {
    const {courseEventId}=await context.params;
    const {supabase,user}=await requireAcademyAction(request,courseEventId,false);
    const {error}=await supabase.from("course_event_interests").delete().eq("course_event_id",courseEventId).eq("profile_id",user.id);
    if(error) throw new AcademyActionError(503,"Could not withdraw your interest. Please try again.");
    return NextResponse.json({message:"Interest withdrawn.",interested:false,status:"success"});
  } catch(error) { return academyActionFailure(error); }
}
