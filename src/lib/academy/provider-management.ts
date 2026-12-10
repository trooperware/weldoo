import {eventVisibilityEnabled} from "@/lib/events/visibility";
import { ACADEMY_MANAGEMENT_PAGE_SIZE, type AcademyManagementSelection } from "@/lib/academy/management-navigation";
import { academyDiscoveryEnabled } from "@/lib/academy/discovery";
import { eventPlatformEnabled, type EventPlatformData } from "@/lib/events/platform";
import { eventLocationEnabled, type EventAddressData } from "@/lib/events/location";
import { eventProgramEnabled, type EventProgram } from "@/lib/events/program";
import { eventContentEnabled, type EventContent } from "@/lib/events/content";
import { eventCoversEnabled } from "@/lib/events/covers";
import { eventsDiscoveryEnabled } from "@/lib/events/filters";
import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database, Tables } from "@/types/database";

export type TrainingProviderForAcademy = Pick<
  Tables<"training_providers">,
  "id" | "location" | "name"
>;

export type TrainingProviderCourseEvent = Pick<
  Tables<"course_events">,
  | "agenda"
  | "archived_at"
  | "capacity"
  | "created_at"
  | "description"
  | "duration_text"
  | "ends_at"
  | "external_registration_url"
  | "id"
  | "level"
  | "location"
  | "online_url"
  | "price_text"
  | "published_at"
  | "recording_url"
  | "starts_at"
  | "status"
  | "title"
  | "topics"
  | "type"
  | "welding_processes"
> & {hidden_previous_status?:string|null;course_roles?:string[];course_language?:string|null} & EventPlatformData & EventAddressData & EventProgram & EventContent & { cover_path?: string | null } & Partial<Pick<Tables<"course_events">, "event_country" | "event_city" | "event_language">>;

type InterestedProfileSummary = Pick<
  Tables<"profiles">,
  "display_name" | "headline" | "id" | "location" | "profile_type"
>;

type InterestedCourseSummary = Pick<
  Tables<"course_events">,
  "id" | "starts_at" | "status" | "title" | "type"
>;

export type TrainingProviderCourseInterest = Pick<
  Tables<"course_event_interests">,
  "created_at" | "id" | "note"
> & {
  courseEvent: InterestedCourseSummary | null;
  profile: InterestedProfileSummary | null;
};

export async function getOwnedTrainingProviderForAcademy(
  supabase: SupabaseClient<Database>,
  profileId: string,
) {
  const { data, error } = await supabase
    .from("training_providers")
    .select("id, name, location")
    .eq("owner_profile_id", profileId)
    .maybeSingle();

  if (error) throw new Error(error.message);

  return data as TrainingProviderForAcademy | null;
}

function providerItemsQuery(supabase:SupabaseClient<Database>,organisationId:string,ownerColumn:"company_id"|"training_provider_id"="training_provider_id") {
  return supabase
    .from("course_events")
    .select(
      "id, type, level, title, description, agenda, topics, welding_processes, location, online_url, external_registration_url, recording_url, starts_at, ends_at, duration_text, capacity, price_text, status, published_at, archived_at, created_at" + (academyDiscoveryEnabled() ? ", course_roles, course_language" : "") + (eventsDiscoveryEnabled() ? ", event_country, event_city, event_language" : "") + (eventCoversEnabled() ? ", cover_path" : "") + (eventContentEnabled() ? ", audience_roles, expectations" : "") + (eventVisibilityEnabled() ? ", hidden_previous_status" : "") + (eventProgramEnabled() ? ", agenda_days, speakers" : "") + (eventLocationEnabled() ? ", event_address" : "") + (eventPlatformEnabled() ? ", event_platform" : ""),
    )
    .eq(ownerColumn, organisationId)
    .order("created_at", { ascending: false }).order("id",{ascending:true});

}
export async function getTrainingProviderCourseEvents(supabase:SupabaseClient<Database>,trainingProviderId:string) {
 const {data,error}=await providerItemsQuery(supabase,trainingProviderId);
 if(error)throw new Error(error.message);
 return (data??[]) as TrainingProviderCourseEvent[];
}
export async function getOwnedAcademyItem(supabase:SupabaseClient<Database>,organisationId:string,itemId:string,ownerColumn:"company_id"|"training_provider_id"="training_provider_id") {
 const {data,error}=await providerItemsQuery(supabase,organisationId,ownerColumn).eq("id",itemId).maybeSingle();
 if(error)throw new Error(error.message);
 return data as TrainingProviderCourseEvent|null;
}
export async function getTrainingProviderAcademyPage(supabase:SupabaseClient<Database>,trainingProviderId:string,selection:AcademyManagementSelection) {
 let query=providerItemsQuery(supabase,trainingProviderId);
 if(selection.scope==="courses")query=query.neq("type","sector_event");
 if(selection.scope==="events")query=query.eq("type","sector_event");
 const start=(selection.page-1)*ACADEMY_MANAGEMENT_PAGE_SIZE;
 const {data,error}=await query.range(start,start+ACADEMY_MANAGEMENT_PAGE_SIZE);
 if(error)throw new Error(error.message);
 const rows=(data??[]) as TrainingProviderCourseEvent[];
 return {items:rows.slice(0,ACADEMY_MANAGEMENT_PAGE_SIZE),hasNext:rows.length>ACADEMY_MANAGEMENT_PAGE_SIZE};
}

export async function getTrainingProviderCourseInterests(
  supabase: SupabaseClient<Database>,
  trainingProviderId: string,
  page=1,
) {
  const { data, error } = await supabase
    .from("course_event_interests")
    .select(
      "id, note, created_at, course_events!inner(id, title, type, status, starts_at, training_provider_id), profiles(id, display_name, headline, location, profile_type)",
    )
    .eq("course_events.training_provider_id", trainingProviderId)
    .order("created_at", { ascending: false }).order("id",{ascending:true}).range((page-1)*20,(page-1)*20+20);

  if (error) throw new Error(error.message);

  const rows = ((data ?? []) as Array<{
    course_events: InterestedCourseSummary | null;
    created_at: string;
    id: string;
    note: string | null;
    profiles: InterestedProfileSummary | null;
  }>).map<TrainingProviderCourseInterest>((row) => ({
    courseEvent: row.course_events,
    created_at: row.created_at,
    id: row.id,
    note: row.note,
    profile: row.profiles,
  }));
  return {items:rows.slice(0,20),hasNext:rows.length>20};
}
