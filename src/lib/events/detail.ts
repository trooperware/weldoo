import { eventPlatformEnabled } from "@/lib/events/platform";
import { eventLocationEnabled } from "@/lib/events/location";
import { eventProgramEnabled } from "@/lib/events/program";
import { eventContentEnabled } from "@/lib/events/content";
import { eventCoversEnabled } from "@/lib/events/covers";
import { cache } from "react";
import { z } from "zod";
import { getPublishedAcademyItemById, getSavedCourseEventForCurrentUser, getCourseEventInterestForCurrentUser } from "@/lib/academy/queries";
import { eventsDiscoveryEnabled } from "@/lib/events/filters";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

// Request-scoped cache shared by page and metadata; no cross-user action state.
export const readEventDetail = cache(async (id: string) => {
  if(!z.string().uuid().safeParse(id).success) return null;
  const item=await getPublishedAcademyItemById(await createSupabaseServerClient(),id,{eventMetadata:eventsDiscoveryEnabled(),eventCover:eventCoversEnabled(),eventContent:eventContentEnabled(),eventProgram:eventProgramEnabled(),eventAddress:eventLocationEnabled(),eventPlatform:eventPlatformEnabled()});
  return item?.type==="sector_event"?item:null;
});
export async function readEventActionState(supabase:SupabaseClient<Database>,id:string,profileId:string) {
  const [saved,interested]=await Promise.allSettled([getSavedCourseEventForCurrentUser(supabase,id,profileId),getCourseEventInterestForCurrentUser(supabase,id,profileId)]);
  return {saved:saved.status==="fulfilled"?Boolean(saved.value):null,interested:interested.status==="fulfilled"?Boolean(interested.value):null};
}
export function eventExternalUrl(value:string|null|undefined) {
  if(!value?.trim()) return null;
  try {const url=new URL(value.trim());return ["https:","http:"].includes(url.protocol)&&!url.username&&!url.password?url.href:null;}catch{return null;}
}
