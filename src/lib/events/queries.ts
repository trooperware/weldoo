import { eventCoversEnabled } from "@/lib/events/covers";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { AcademyItem } from "@/lib/academy/queries";
import type { Database } from "@/types/database";
import { eventFilterValues, COUNTRY_CODES, EVENT_LANGUAGES, EVENT_PAGE_SIZE, type EventSelection } from "@/lib/events/filters";

export type EventCalendarDay = { day: string; count: number; events: { id: string; title: string }[] };
export type EventDiscoveryResult = {
  items: AcademyItem[]; totalCount: number; page: number;
  days: EventCalendarDay[]; monthCount: number; undatedCount: number;
  countries: string[]; cities: string[]; languages: string[];
};
const resultSchema = z.object({
  items: z.array(z.object({id:z.string().uuid(),title:z.string(),location:z.string().nullable(),online_url:z.string().nullable(),starts_at:z.string().nullable(),ends_at:z.string().nullable(),provider:z.object({id:z.string().uuid(),name:z.string(),location:z.string().nullable(),logo_url:z.string().nullable()}).nullable()}).passthrough()).max(EVENT_PAGE_SIZE),
  totalCount:z.number().int().nonnegative(),page:z.number().int().min(1),
  days:z.array(z.object({day:z.string().regex(/^\d{4}-\d{2}-\d{2}$/),count:z.number().int().positive(),events:z.array(z.object({id:z.string().uuid(),title:z.string()})).max(3)})).max(31),
  monthCount:z.number().int().nonnegative(),undatedCount:z.number().int().nonnegative(),
  cities:z.array(z.string().max(120)).max(200),countries:z.array(z.enum(COUNTRY_CODES)).max(249),languages:z.array(z.enum(EVENT_LANGUAGES)).max(EVENT_LANGUAGES.length),
});
export async function getEventDiscovery(supabase: SupabaseClient<Database>, selection: EventSelection): Promise<EventDiscoveryResult> {
  if (selection.invalid) throw new Error("Invalid event selection");
  const f = selection.filters;
  const multiple = [f.mode,f.country,f.city,f.language].some(v => eventFilterValues(v).length > 1);
  const value = (v: string | string[] | undefined) => multiple ? (eventFilterValues(v).length ? eventFilterValues(v) : undefined) : eventFilterValues(v)[0];
  const args = {
    filter_query:f.query,filter_mode:value(f.mode),filter_country:value(f.country),filter_city:value(f.city),filter_language:value(f.language),
    filter_location:f.location,filter_topic:f.topic,date_from:f.from,date_to:f.to,
    calendar_month:`${selection.month}-01`,calendar_view:selection.view === "calendar",page_number:selection.page,
  };
  // Same typed boundary as the existing RPCs for the hand-maintained schema.
  const {data,error} = await supabase.rpc((multiple ? "events_discovery_multi_page" : "events_discovery_page") as never, args as never);
  if (error || !data) throw new Error("Could not load events");
  const result = resultSchema.parse(data) as EventDiscoveryResult;
  if (eventCoversEnabled() && result.items.length) {
    const { data: covers, error: coverError } = await supabase.from("course_events").select("id, cover_path").in("id", result.items.map(item => item.id)).eq("status", "published").eq("type", "sector_event");
    if (!coverError && covers) {
      const paths = new Map((covers as Array<{ id: string; cover_path: string | null }>).map(item => [item.id, item.cover_path]));
      result.items = result.items.map(item => ({ ...item, cover_path: paths.get(item.id) ?? null }));
    }
  }
  return result;
}
