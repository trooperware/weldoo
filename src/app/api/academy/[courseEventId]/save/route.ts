import {premiumResponse} from "@/lib/plans/freemium";
import { NextResponse } from "next/server";
import { academyActionFailure, AcademyActionError, requireAcademyAction } from "@/lib/academy/action-access";

type Context = { params: Promise<{ courseEventId: string }> };
export async function POST(request: Request, context: Context) {
  const denied=await premiumResponse(); if(denied)return denied;
  try {
    const {courseEventId}=await context.params;
    const {supabase,user}=await requireAcademyAction(request,courseEventId,true);
    const {error}=await supabase.from("saved_items").insert([{course_event_id:courseEventId,item_type:"course_event",profile_id:user.id}] as never[]);
    if(error && error.code!=="23505") throw new AcademyActionError(error.code==="42501"?409:503,error.code==="42501"?"This item may no longer be available. Reload this page.":"Could not save this item. Please try again.");
    return NextResponse.json({message:"Item saved.",saved:true,status:"success"});
  } catch(error) { return academyActionFailure(error); }
}
export async function DELETE(request: Request, context: Context) {
  const denied=await premiumResponse(); if(denied)return denied;
  try {
    const {courseEventId}=await context.params;
    const {supabase,user}=await requireAcademyAction(request,courseEventId,false);
    const {error}=await supabase.from("saved_items").delete().eq("profile_id",user.id).eq("item_type","course_event").eq("course_event_id",courseEventId);
    if(error) throw new AcademyActionError(503,"Could not remove this saved item. Please try again.");
    return NextResponse.json({message:"Saved item removed.",saved:false,status:"success"});
  } catch(error) { return academyActionFailure(error); }
}
