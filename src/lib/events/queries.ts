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
export async function getEventDiscovery(supabase: SupabaseClient<Database>, selection: EventSelection,zone="UTC"): Promise<EventDiscoveryResult> {
  if (selection.invalid) throw new Error("Invalid event selection");
  const f = selection.filters;
  const multiple = [f.mode,f.country,f.city,f.language].some(v => eventFilterValues(v).length > 1);
  const byStart = selection.view === "calendar" || Boolean(f.startsOn);
  const args = (arrays: boolean) => {
    const value = (filter: string | string[] | undefined) => {
      const values = eventFilterValues(filter);
      return arrays && values.length ? values : values[0];
    };
    return {
      filter_query:f.query, filter_mode:value(f.mode), filter_country:value(f.country),
      filter_city:value(f.city), filter_language:value(f.language), filter_location:f.location,
      filter_topic:f.topic, date_from:f.from, date_to:f.to, calendar_month:`${selection.month}-01`,
      calendar_view:selection.view === "calendar", page_number:selection.page,
    };
  };
  const legacyRpc = multiple ? "events_discovery_multi_page" : "events_discovery_page";
  const localized=zone!=="UTC"&&(byStart||Boolean(f.from||f.to));
  const {data,error} = localized
    ? await supabase.rpc("events_local_page" as never,{...args(true),viewer_zone:zone,start_only:byStart} as never)
    : await supabase.rpc((byStart ? "events_starting_page" : legacyRpc) as never, args(byStart || multiple) as never);
  let result: EventDiscoveryResult;
  if (!localized && byStart && error?.code === "PGRST202") {
    // Pre-0077 databases expose only the overlap-based RPC. Read all pages of
    // the requested interval: its old three-item day previews can omit starters.
    const first = selection.month + "-01";
    const end = new Date(first + "T00:00:00Z");
    end.setUTCMonth(end.getUTCMonth() + 1, 0);
    const last = end.toISOString().slice(0,10);
    const from = selection.view === "grid" ? f.startsOn! : f.from && f.from > first ? f.from : first;
    const to = selection.view === "grid" ? f.startsOn! : f.to && f.to < last ? f.to : last;
    const items: AcademyItem[] = [];
    let page = 1;
    let batch: EventDiscoveryResult;
    do {
      const response = await supabase.rpc(legacyRpc as never, {
        ...args(multiple), date_from:from, date_to:to < from ? from : to,
        calendar_view:false, page_number:page,
      } as never);
      if (response.error) throw new Error("Could not load events");
      batch = resultSchema.parse(response.data) as EventDiscoveryResult;
      for (const item of batch.items) {
        const day = item.starts_at && new Date(item.starts_at).toISOString().slice(0,10);
        if (day && day >= from && day <= to) items.push(item);
      }
      page++;
    } while (from <= to && batch.items.length === EVENT_PAGE_SIZE && (page - 1) * EVENT_PAGE_SIZE < batch.totalCount);
    const days = new Map<string, EventCalendarDay>();
    let pageResult = batch;
    if (selection.view === "calendar") {
      const original = await supabase.rpc(legacyRpc as never, {...args(multiple), calendar_view:false} as never);
      if (original.error) throw new Error("Could not load events");
      pageResult = resultSchema.parse(original.data) as EventDiscoveryResult;
    }
    if (selection.view === "calendar") {
      for (const item of [...items].sort((a,b) => Date.parse(a.starts_at!) - Date.parse(b.starts_at!) || a.id.localeCompare(b.id))) {
        const day = new Date(item.starts_at!).toISOString().slice(0,10);
        const group = days.get(day) ?? {day, count:0, events:[]};
        group.count++;
        if (group.events.length < 3) group.events.push({id:item.id, title:item.title});
        days.set(day, group);
      }
    }
    const offset = (selection.page - 1) * EVENT_PAGE_SIZE;
    result = selection.view === "calendar"
      ? {...pageResult, days:[...days.values()], monthCount:items.length}
      : {...batch, items:items.slice(offset,offset+EVENT_PAGE_SIZE), page:selection.page, totalCount:items.length};
  } else {
    if (error || !data) throw new Error("Could not load events");
    result = resultSchema.parse(data) as EventDiscoveryResult;
  }
  const includeCovers = eventCoversEnabled();
  if (result.items.length && (includeCovers || result.items.some(item => !item.provider))) {
    const { data, error } = await supabase.from("course_events")
      .select("id, companies(id,name,location,logo_url)" + (includeCovers ? ", cover_path" : ""))
      .in("id", result.items.map(item => item.id)).eq("status", "published").eq("type", "sector_event");
    if (!error && data) {
      const details = new Map((data as Array<{id:string; companies:AcademyItem["provider"]; cover_path?:string|null}>).map(row => [row.id, row]));
      result.items = result.items.map(item => {
        const row = details.get(item.id);
        return {...item, provider:item.provider ?? row?.companies ?? null, ...(includeCovers ? {cover_path:row?.cover_path ?? null} : {})};
      });
    }
  }
  return result;
}
