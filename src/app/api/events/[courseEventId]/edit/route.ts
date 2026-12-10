import { NextResponse } from "next/server";
import { z } from "zod";
import { requireCourseManagement } from "@/lib/academy/course-management-access";
import { AcademyActionError,academyActionFailure } from "@/lib/academy/action-access";
import { getOwnedAcademyItem } from "@/lib/academy/provider-management";
import { eventProgramEnabled,eventAgendaDetailsEnabled } from "@/lib/events/program";
import { eventCoversEnabled } from "@/lib/events/covers";
import { eventContentEnabled } from "@/lib/events/content";
import { eventsDiscoveryEnabled } from "@/lib/events/filters";
import { eventLocationEnabled } from "@/lib/events/location";
import { eventPlatformEnabled } from "@/lib/events/platform";
import { eventSpeakerPhotosEnabled } from "@/lib/events/speaker-photos";
export async function GET(request:Request,{params}:{params:Promise<{courseEventId:string}>}){
 try{
  const {supabase,user,organisation:provider,ownerColumn}=await requireCourseManagement(request);
  const {courseEventId}=await params;
  if(!z.string().uuid().safeParse(courseEventId).success)throw new AcademyActionError(400,"Invalid event.");
  const item=await getOwnedAcademyItem(supabase,provider.id,courseEventId,ownerColumn);
  if(!item||item.type!=="sector_event")throw new AcademyActionError(404,"Event not found.");
  return NextResponse.json({status:"success",item,provider,viewerId:user.id,features:{metadataEnabled:eventsDiscoveryEnabled(),platformEnabled:eventPlatformEnabled(),locationEnabled:eventLocationEnabled(),programEnabled:eventProgramEnabled(),agendaDetailsEnabled:eventAgendaDetailsEnabled(),speakerPhotosEnabled:eventSpeakerPhotosEnabled(),contentEnabled:eventContentEnabled(),coversEnabled:eventCoversEnabled()}},{headers:{"Cache-Control":"private, no-store"}});
 }catch(error){return academyActionFailure(error instanceof AcademyActionError?error:new AcademyActionError(503,"Could not load this event. Please retry."));}
}
