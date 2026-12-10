import {premiumResponse} from "@/lib/plans/freemium";
import { NextResponse } from "next/server";
import { z } from "zod";
import { AcademyActionError, academyActionFailure, requireAcademyAction } from "@/lib/academy/action-access";
import { eventFeedSharingEnabled } from "@/lib/events/feed-sharing";
export async function POST(request: Request, { params }: { params: Promise<{ courseEventId: string }> }) {
  const denied=await premiumResponse(); if(denied)return denied;
  try {
    const {courseEventId}=await params;
    const parsed=z.strictObject({requestId:z.string().uuid(),thoughts:z.string().trim().max(5000)}).safeParse(await request.json().catch(()=>null));
    if(!parsed.success)throw new AcademyActionError(400,"Use a valid share request and 5000 characters or fewer.");
    const {supabase}=await requireAcademyAction(request,courseEventId,true);
    if(!eventFeedSharingEnabled())throw new AcademyActionError(503,"Sharing events to the feed is not available yet.");
    const {data,error}=await supabase.rpc("share_event_to_feed" as never,{target_event_id:courseEventId,request_post_id:parsed.data.requestId,thoughts:parsed.data.thoughts} as never);
    if(error||typeof data!=="string")throw new AcademyActionError(error?.code==='42501'?403:error?.code==='22023'?404:error?.code==='23505'?409:503,"Could not confirm this share. Please retry the same request.");
    return NextResponse.json({status:'success',postId:data},{headers:{'Cache-Control':'private, no-store'}});
  }catch(error){return academyActionFailure(error);}
}
