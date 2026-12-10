import {eventVisibilityEnabled} from "@/lib/events/visibility";
import { verifySpeakerPhotos } from "@/lib/events/speaker-photo-storage";
import { z } from "zod";
import { academyDiscoveryEnabled } from "@/lib/academy/discovery";
import { eventPlatformEnabled } from "@/lib/events/platform";
import { eventLocationEnabled, eventHasOnlineLocation } from "@/lib/events/location";
import { eventAgendaDetailsEnabled, hasAgendaDetails, eventProgramEnabled } from "@/lib/events/program";
import { eventContentEnabled } from "@/lib/events/content";
import { eventCoversEnabled } from "@/lib/events/covers";
import { verifyEventCover } from "@/lib/events/cover-storage";
import { NextResponse } from "next/server";
import { eventsDiscoveryEnabled } from "@/lib/events/filters";
import { requireCourseManagement } from "@/lib/academy/course-management-access";
import { AcademyActionError, academyActionFailure } from "@/lib/academy/action-access";
import { courseEventFormSchema, getCourseEventFieldErrors } from "@/lib/validators/course-event";

export async function POST(request: Request) {
  try {
    const { supabase, user, organisation: provider, ownerColumn } = await requireCourseManagement(request);
    const formData = await request.formData().catch(() => null);
    if (!formData) throw new AcademyActionError(400, "Use a valid course or event form.");
    const allowed = Object.keys(courseEventFormSchema.shape);
    for (const key of formData.keys()) {
      if (!allowed.includes(key) || formData.getAll(key).length !== 1 || typeof formData.get(key) !== "string")
        throw new AcademyActionError(400, "The form contains unsupported or repeated fields.");
    }
    const metadataEnabled = eventsDiscoveryEnabled();
    if (!metadataEnabled && ["eventCountry", "eventCity", "eventLanguage"].some(key => Boolean(formData.get(key))))
      throw new AcademyActionError(400, "Event details are not available yet.");
    const parsed = courseEventFormSchema.safeParse({
      courseRoles: formData.get("courseRoles"),
      courseLanguage: formData.get("courseLanguage"),
      agendaDays: formData.get("agendaDays"),
      speakers: formData.get("speakers"),
      audienceRoles: formData.get("audienceRoles"),
      expectations: formData.get("expectations"),
      coverPath: formData.get("coverPath"),
      agenda: formData.get("agenda"),
      capacity: formData.get("capacity"),
      courseEventId: formData.get("courseEventId"),
      expectedStatus: formData.get("expectedStatus"),
      description: formData.get("description"),
      durationText: formData.get("durationText"),
      eventPlatform: formData.get("eventPlatform"),
      eventAddress: formData.get("eventAddress"),
      eventCountry: formData.get("eventCountry") ?? undefined,
      eventCity: formData.get("eventCity") ?? undefined,
      eventLanguage: formData.get("eventLanguage") ?? undefined,
      endsAt: formData.get("endsAt"),
      externalRegistrationUrl: formData.get("externalRegistrationUrl"),
      level: formData.get("level"),
      location: formData.get("location"),
      onlineUrl: formData.get("onlineUrl"),
      priceText: formData.get("priceText"),
      recordingUrl: formData.get("recordingUrl"),
      startsAt: formData.get("startsAt"),
      status: formData.get("status") || "draft",
      title: formData.get("title"),
      topics: formData.get("topics"),
      type: formData.get("type"),
      weldingProcesses: formData.get("weldingProcesses"),
    });

    if (!parsed.success) return NextResponse.json({errors:getCourseEventFieldErrors(parsed.error),message:"Review the highlighted fields.",status:"error"},{status:400});
    const data = parsed.data;
    const companyEvent = ownerColumn === "company_id";
    if (companyEvent && (!data.courseEventId || data.type !== "sector_event"))
      throw new AcademyActionError(403, "Use the event editor to update a Company event.");
    const creationId=request.headers.get("X-Weldoo-Academy-Request");
    if(creationId&&!z.string().uuid().safeParse(creationId).success)throw new AcademyActionError(400,"Use a valid creation request.");
    if(creationId&&data.courseEventId)throw new AcademyActionError(400,"Creation requests cannot update existing items.");
    const courseMetadataEnabled = academyDiscoveryEnabled();
    if (!courseMetadataEnabled && (data.courseRoles.length || data.courseLanguage)) throw new AcademyActionError(400, "Course discovery details are not available yet.");
    const platformEnabled = eventPlatformEnabled();
    if (data.eventPlatform && !platformEnabled) throw new AcademyActionError(400, "Event platforms are not available yet.");
    const locationEnabled = eventLocationEnabled();
    const online = eventHasOnlineLocation(data.location, data.onlineUrl);
    if (data.eventAddress && (!locationEnabled || data.type !== "sector_event")) throw new AcademyActionError(400, "Street addresses are available for events only.");
    const programEnabled = eventProgramEnabled();
    if (!eventAgendaDetailsEnabled() && hasAgendaDetails(data.agendaDays)) throw new AcademyActionError(400, "Session start, end and description are not available yet.");
    if ((data.agendaDays.length || data.speakers.length) && (!programEnabled || data.type !== "sector_event")) throw new AcademyActionError(400, "Structured agenda and speakers are available for events only.");
    const contentEnabled = eventContentEnabled();
    if ((data.audienceRoles.length || data.expectations.length) && (!contentEnabled || data.type !== "sector_event")) throw new AcademyActionError(400, "Audience and expectations are available for events only.");
    if (data.coverPath && (!eventCoversEnabled() || data.type !== "sector_event")) throw new AcademyActionError(400, "Cover images are available for events only.");
    await verifySpeakerPhotos(supabase, data.speakers, user.id);
    if (data.coverPath) await verifyEventCover(supabase, data.coverPath, user.id);
    const now = new Date().toISOString();
    const payload = {
      ...(courseMetadataEnabled && formData.has("courseRoles") ? {course_roles:data.courseRoles} : {}),
      ...(courseMetadataEnabled && formData.has("courseLanguage") ? {course_language:data.courseLanguage ?? null} : {}),
      ...(platformEnabled && (formData.has("eventPlatform") || (data.type === "sector_event" && !online)) ? { event_platform: online ? data.eventPlatform ?? null : null } : {}),
      ...(locationEnabled && (formData.has("eventAddress") || (data.type === "sector_event" && online)) ? { event_address: online ? null : data.eventAddress ?? null } : {}),
      ...(programEnabled && formData.has("agendaDays") ? { agenda_days: data.agendaDays } : {}),
      ...(programEnabled && formData.has("speakers") ? { speakers: data.speakers } : {}),
      ...(contentEnabled && formData.has("audienceRoles") ? { audience_roles: data.audienceRoles } : {}),
      ...(contentEnabled && formData.has("expectations") ? { expectations: data.expectations } : {}),
      ...(metadataEnabled && formData.has("eventCountry") ? { event_country: data.eventCountry ?? null } : {}),
      ...(metadataEnabled && formData.has("eventCity") ? { event_city: data.eventCity ?? null } : {}),
      ...(locationEnabled && metadataEnabled && data.type === "sector_event" && online ? { event_country: null, event_city: null } : {}),
      ...(metadataEnabled && formData.has("eventLanguage") ? { event_language: data.eventLanguage ?? null } : {}),
      ...(eventCoversEnabled() && formData.has("coverPath") ? { cover_path: data.coverPath ?? null } : {}),
      ...(formData.has("agenda") ? { agenda: data.agenda ?? null } : {}),
      capacity: data.capacity ?? null,
      description: data.description,
      duration_text: data.durationText ?? null,
      ends_at: data.endsAt ?? null,
      external_registration_url: data.externalRegistrationUrl ?? null,
      level: data.level ?? null,
      location: data.location ?? null,
      online_url: data.onlineUrl ?? null,
      price_text: data.priceText ?? null,
      recording_url: data.recordingUrl ?? null,
      starts_at: data.startsAt ?? null,
      status: data.status,
      title: data.title,
      topics: data.topics,
      [ownerColumn]: provider.id,
      type: data.type,
      welding_processes: data.weldingProcesses,
    };

    if (data.courseEventId) {
      const ownedRow = supabase.from("course_events")
        .select("id, published_at, status" + (eventVisibilityEnabled()?", hidden_previous_status":"") + (platformEnabled ? ", event_platform" : "") + (courseMetadataEnabled ? ", course_roles, course_language" : "")).eq("id", data.courseEventId).eq(ownerColumn, provider.id);
      const {data:row,error}=await (companyEvent ? ownedRow.eq("type","sector_event") : ownedRow).maybeSingle();
      if (error) throw new AcademyActionError(503, "Could not load this item. Please try again.");
      if (!row) throw new AcademyActionError(404, "Item not found or not owned by your centre.");
      const existing = row as { id:string; published_at:string|null; status:string; hidden_previous_status?:string|null; event_platform?:string|null; course_roles?:string[]; course_language?:string|null };
      if (data.expectedStatus && data.expectedStatus !== existing.status)
        throw new AcademyActionError(409, "This item's status has changed. Reload before saving.");
      if (courseMetadataEnabled && data.type === "sector_event" && ((payload.course_roles ?? existing.course_roles ?? []).length || (payload.course_language === undefined ? existing.course_language : payload.course_language)))
        throw new AcademyActionError(400, "Clear the course audience and language before converting this item to an event.");
      const savedPlatform = payload.event_platform === undefined ? existing.event_platform : payload.event_platform;
      if (platformEnabled && savedPlatform) {
        if (data.type !== "sector_event") throw new AcademyActionError(400, "Clear the event platform before converting this item to a course.");
        if ((data.status === "published" && !data.onlineUrl) || (data.onlineUrl && /\s/.test(data.onlineUrl)))
          return NextResponse.json({status:"error",message:"Review the highlighted fields.",errors:{onlineUrl:"Add a valid meeting URL without spaces before publishing."}},{status:400});
      }
      const update = supabase.from("course_events").update({
        ...payload, ...(existing.hidden_previous_status?{status:"archived",hidden_previous_status:data.status}:{}), archived_at:existing.hidden_previous_status?now:null, published_at:data.status === "published" ? existing.published_at ?? now : null,
      } as never).eq("id",data.courseEventId).eq(ownerColumn,provider.id).eq("status",existing.status);
      const {data:updated,error:updateError}=await (companyEvent ? update.eq("type","sector_event") : update).select("id").maybeSingle();
      if (updateError) throw new AcademyActionError(updateError.code === "42501" ? 409 : 503, "Could not update this item. Reload and try again.");
      if (!updated) throw new AcademyActionError(409,"This item changed or is no longer available. Reload before saving.");
      return NextResponse.json({courseEventId:(updated as {id:string}).id,message:data.status === "published" ? "Item published." : "Item saved as draft.",status:"success"});
    }
    const readReceipt=async()=> {
      if(!creationId)return null;
      const {data:receipt,error}=await supabase.from("course_events").select("id, title, status").eq("id",creationId).eq(ownerColumn,provider.id).eq("created_by_profile_id",user.id).maybeSingle();
      if(error)throw new AcademyActionError(503,"Could not confirm the save. Please retry.");
      return receipt as {id:string;title:string;status:string}|null;
    };
    const receiptResponse=(row:{id:string;title:string;status:string},repeated=false)=>NextResponse.json({courseEventId:row.id,status:"success",message:repeated?"This request was already saved. Review the saved item before making changes.":row.status==="published"?"Item published.":"Item saved as draft."});
    const existingReceipt=await readReceipt();
    if(existingReceipt)return receiptResponse(existingReceipt,true);
    const {data:created,error} = await supabase.from("course_events").insert([{
      ...payload,...(creationId?{id:creationId}:{}),created_by_profile_id:user.id,published_at:data.status === "published" ? now : null,
    }] as never[]).select("id, title, status").single();
    if(error?.code==="23505"&&creationId){const concurrent=await readReceipt();if(concurrent)return receiptResponse(concurrent,true);throw new AcademyActionError(409,"This creation request is unavailable. Reload to start a new item.");}
    if (error || !created) throw new AcademyActionError(error?.code === "42501" ? 409 : 503,"Could not confirm the save. Please retry.");
    return receiptResponse(created);
  } catch (error) { return academyActionFailure(error); }
}
