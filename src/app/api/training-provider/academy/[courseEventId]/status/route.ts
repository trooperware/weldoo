import {academyDiscoveryEnabled} from "@/lib/academy/discovery";
import { eventPlatformEnabled } from "@/lib/events/platform";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAcademyManagement } from "@/lib/academy/management-access";
import { AcademyActionError, academyActionFailure } from "@/lib/academy/action-access";
import { courseEventFormSchema } from "@/lib/validators/course-event";
import { eventsDiscoveryEnabled } from "@/lib/events/filters";
import type { Tables } from "@/types/database";

type Context = {params:Promise<{courseEventId:string}>};
const actionSchema = z.strictObject({
  action:z.enum(["archive","draft","publish"]),
  expectedStatus:z.enum(["draft","published","closed","archived"]).optional(),
});
export async function PATCH(request:Request,context:Context) {
  try {
    const {supabase,provider}=await requireAcademyManagement(request);
    const {courseEventId}=await context.params;
    if(!z.string().uuid().safeParse(courseEventId).success) throw new AcademyActionError(400,"Invalid course or event.");
    const parsed=actionSchema.safeParse(await request.json().catch(()=>null));
    if(!parsed.success) throw new AcademyActionError(400,"Unsupported item status action.");
    const {data,error}=await supabase.from("course_events").select("*").eq("id",courseEventId).eq("training_provider_id",provider.id).maybeSingle();
    if(error) throw new AcademyActionError(503,"Could not load this item. Please try again.");
    if(!data) throw new AcademyActionError(404,"Item not found or not owned by your centre.");
    const item=data as Tables<"course_events">;
    if(parsed.data.expectedStatus && parsed.data.expectedStatus!==item.status) throw new AcademyActionError(409,"This item's status has changed. Reload before continuing.");
    if(parsed.data.action==="publish") {
      const valid=courseEventFormSchema.safeParse({
        courseRoles:academyDiscoveryEnabled()?item.course_roles:undefined,courseLanguage:academyDiscoveryEnabled()?item.course_language:undefined,
        eventPlatform:eventPlatformEnabled()?item.event_platform:undefined,
        agenda:item.agenda,capacity:item.capacity,description:item.description,durationText:item.duration_text,
        eventCountry:eventsDiscoveryEnabled()?item.event_country:undefined,eventCity:eventsDiscoveryEnabled()?item.event_city:undefined,eventLanguage:eventsDiscoveryEnabled()?item.event_language:undefined,
        endsAt:item.ends_at ? new Date(item.ends_at).toISOString() : undefined,externalRegistrationUrl:item.external_registration_url,level:item.level,location:item.location,onlineUrl:item.online_url,
        priceText:item.price_text,recordingUrl:item.recording_url,startsAt:item.starts_at ? new Date(item.starts_at).toISOString() : undefined,status:"published",title:item.title,topics:item.topics,type:item.type,weldingProcesses:item.welding_processes,
      });
      if(!valid.success) throw new AcademyActionError(400,"Edit and correct this item's fields before publishing.");
    }
    const now=new Date().toISOString();
    const update=parsed.data.action==="archive"?{status:"archived",archived_at:item.archived_at??now}:parsed.data.action==="draft"?{status:"draft",archived_at:null,published_at:null}:{status:"published",archived_at:null,published_at:item.published_at??now};
    const {data:updated,error:updateError}=await supabase.from("course_events").update(update as never).eq("id",courseEventId).eq("training_provider_id",provider.id).eq("status",item.status).select("id").maybeSingle();
    if(updateError) throw new AcademyActionError(updateError.code==="42501"?409:503,"Could not update this item. Reload and try again.");
    if(!updated) throw new AcademyActionError(409,"This item changed or is no longer available. Reload before continuing.");
    return NextResponse.json({status:"success",message:parsed.data.action==="archive"?"Item archived.":parsed.data.action==="draft"?"Item moved to draft.":"Item published."});
  } catch(error) {return academyActionFailure(error);}
}
