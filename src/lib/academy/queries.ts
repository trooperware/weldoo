import {academyCatalogEnabled} from "@/lib/academy/catalog";
import { academyDiscoveryEnabled, academyDate, COURSE_LANGUAGES, COURSE_ROLES } from "@/lib/academy/discovery";
import type { EventPlatformData } from "@/lib/events/platform";
import type { EventAddressData } from "@/lib/events/location";
import type { EventProgram } from "@/lib/events/program";
import type { EventContent } from "@/lib/events/content";
import { eventCoversEnabled } from "@/lib/events/covers";
import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database, Enums, Tables } from "@/types/database";

const academyOptions = {
  type: ["online_course", "webinar", "in_person_course", "workshop"],
  level: ["basic", "intermediate", "advanced"],
  role: COURSE_ROLES.map(role => role.value),
  language: COURSE_LANGUAGES,
} as const;
export type AcademyChoice = keyof typeof academyOptions;
export function academyValues(value?: string | string[]): string[] {
  return Array.isArray(value) ? value : value ? [value] : [];
}
export function toggleAcademyChoice(filters: AcademyFilters, key: AcademyChoice, value: string) {
  const current = academyValues(filters[key]);
  const next = current.includes(value) ? current.filter(item => item !== value) : [...current, value];
  return { ...filters, [key]: next.length ? next : undefined, page: 1 };
}

export type AcademyFilters = {
  dateFrom?: string;
  dateTo?: string;
  language?: string | string[];
  role?: string | string[];
  page?: number;
  invalid?: boolean;
  level?: Enums<"course_level"> | Enums<"course_level">[];
  location?: string;
  process?: string;
  provider?: string;
  query?: string;
  topic?: string;
  type?: Exclude<Enums<"course_event_type">, "sector_event"> | Exclude<Enums<"course_event_type">, "sector_event">[];
};

type TrainingProviderSummary = Pick<
  Tables<"training_providers">,
  "id" | "location" | "logo_url" | "name"
>;

type TrainingProviderDetail = Pick<
  Tables<"training_providers">,
  "contact_email" | "description" | "id" | "location" | "logo_url" | "name" | "website_url"
>;

export type AcademyItem = Pick<
  Tables<"course_events">,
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
  | "starts_at"
  | "title"
  | "topics"
  | "type"
  | "welding_processes"
> & {
  provider: TrainingProviderSummary | null;
  cover_path?: string | null;
  rating?: number | null;
  enrolled_count?: number;
};

export type AcademyListingResult = {
  items: AcademyItem[];
  totalCount: number;
  page?: number;
  paginated?: boolean;
};

export type EventFilters = {
  location?: string;
  mode?: "in_person" | "virtual";
  query?: string;
  topic?: string;
};

export type EventsListingResult = {
  items: AcademyItem[];
  totalCount: number;
};

export type AcademyDetail = Pick<
  Tables<"course_events">,
  | "agenda"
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
  | "title"
  | "topics"
  | "type"
  | "welding_processes"
> & {
  provider: TrainingProviderDetail | null;
} & {course_roles?:string[];course_language?:string|null;course_instructor?:string|null} & EventPlatformData & EventAddressData & EventProgram & EventContent & { cover_path?: string | null } & Partial<Pick<Tables<"course_events">, "event_country" | "event_city" | "event_language">>;

function normalizeFilter(value?: string | string[]) {
  const normalized = typeof value === "string" ? value.trim() : undefined;
  return normalized ? normalized.slice(0, 120) : undefined;
}

function normalizeLike(value: string) {
  return `%${value.replaceAll("%", "\\%").replaceAll("_", "\\_")}%`;
}

export function parseAcademyFilters(params: Record<string, string | string[] | undefined>): AcademyFilters {
  const dateFrom = academyDate(params.from), dateTo = academyDate(params.to);
  const page = typeof params.page === "string" && /^[1-9]\d{0,3}$/.test(params.page) ? Number(params.page) : 1;
  let invalid = Object.entries(params).some(([key,value]) => Array.isArray(value) && !Object.hasOwn(academyOptions,key)) ||
    Boolean(params.from && !dateFrom || params.to && !dateTo || dateFrom && dateTo && dateFrom > dateTo || params.page && String(page)!==params.page);
  function selection<T extends string>(raw: string | string[] | undefined, options: readonly T[]) {
    const values = [...new Set(academyValues(raw).map(s => s.trim()).filter(Boolean))];
    const valid = values.filter((s): s is T => options.includes(s as T));
    if (valid.length !== values.length) invalid = true;
    return valid.length > 1 ? valid : valid[0];
  }
  return {
    dateFrom: dateFrom && dateTo && dateFrom > dateTo ? undefined : dateFrom,
    dateTo: dateFrom && dateTo && dateFrom > dateTo ? undefined : dateTo,
    language: selection(params.language, academyOptions.language), role: selection(params.role, academyOptions.role),
    type: selection(params.type, academyOptions.type), level: selection(params.level, academyOptions.level),
    page, invalid,
    location: normalizeFilter(params.location),
    process: normalizeFilter(params.process),
    provider: normalizeFilter(params.provider),
    query: normalizeFilter(params.q),
    topic: normalizeFilter(params.topic),

  };
}

export function getAcademyHref(filters: AcademyFilters) {
  const params = new URLSearchParams();

  if (filters.dateFrom) params.set("from", filters.dateFrom);
  if (filters.dateTo) params.set("to", filters.dateTo);
  for (const value of academyValues(filters.language)) params.append("language", value);
  for (const value of academyValues(filters.role)) params.append("role", value);
  if (filters.page && filters.page > 1) params.set("page", String(filters.page));
  if (filters.query) params.set("q", filters.query);
  for (const value of academyValues(filters.type)) params.append("type", value);
  for (const value of academyValues(filters.level)) params.append("level", value);
  if (filters.location) params.set("location", filters.location);
  if (filters.process) params.set("process", filters.process);
  if (filters.topic) params.set("topic", filters.topic);
  if (filters.provider) params.set("provider", filters.provider);

  const query = params.toString();
  return query ? `/academy?${query}` : "/academy";
}

export function hasActiveAcademyFilters(filters: AcademyFilters) {
  return Boolean(
    filters.dateFrom || filters.dateTo || filters.language || filters.role || filters.query ||
      filters.type ||
      filters.level ||
      filters.location ||
      filters.process ||
      filters.topic ||
      filters.provider,
  );
}

export function parseEventFilters(params: Record<string, string | string[] | undefined>): EventFilters {
  const normalized = (value: string | string[] | undefined) => typeof value === "string" ? normalizeFilter(value) : undefined;
  const mode = normalized(params.mode);

  return {
    location: normalized(params.location),
    mode: mode === "in_person" || mode === "virtual" ? mode : undefined,
    query: normalized(params.q),
    topic: normalized(params.topic),
  };
}

export function getEventsHref(filters: EventFilters) {
  const params = new URLSearchParams();

  if (filters.query) params.set("q", filters.query);
  if (filters.location) params.set("location", filters.location);
  if (filters.mode) params.set("mode", filters.mode);
  if (filters.topic) params.set("topic", filters.topic);

  const query = params.toString();
  return query ? `/events?${query}` : "/events";
}

export function hasActiveEventFilters(filters: EventFilters) {
  return Boolean(filters.query || filters.location || filters.mode || filters.topic);
}

async function withCatalogMetadata(supabase:SupabaseClient<Database>, items:AcademyItem[]) {
 if(!academyCatalogEnabled()||!items.length)return items;
 const {data,error}=await supabase.rpc('academy_catalog_metadata' as never,{course_ids:items.map(item=>item.id)} as never);
 if(error||!Array.isArray(data))throw new Error('Course metadata could not load.');
 const metadata=new Map((data as unknown as Array<{id:string;cover_path:string|null;rating:number|null;enrolled_count:number}>).map(item=>[item.id,item]));
 return items.map(item=>({...item,...metadata.get(item.id)}));
}

export async function getAcademyListing(
  supabase: SupabaseClient<Database>,
  filters: AcademyFilters,zone="UTC",
): Promise<AcademyListingResult> {
  if (academyDiscoveryEnabled()) {
    const selection = Object.fromEntries(Object.entries(filters).filter(([key,value])=>key!=="page" && key!=="invalid" && value !== undefined));
    const page = filters.page ?? 1;
    const localized=zone!=="UTC"&&Boolean(filters.dateFrom||filters.dateTo);
    const {data,error} = localized?await supabase.rpc("academy_local_page" as never,{filters:selection,page_number:page,viewer_zone:zone,catalog:academyCatalogEnabled()} as never):await supabase.rpc((academyCatalogEnabled()?"academy_discovery_v23_page":"academy_discovery_page") as never, {filters: selection, page_number: page} as never);
    if (error || !data || typeof data !== "object" || Array.isArray(data)) throw new Error("Courses could not load.");
    const result = data as unknown as AcademyListingResult;
    if (!Array.isArray(result.items) || typeof result.totalCount !== "number" || !Number.isInteger(result.page)) throw new Error("Courses could not load.");
    return {...result,items:await withCatalogMetadata(supabase,result.items),paginated:true};
  }
  let query = supabase
    .from("course_events")
    .select(
      "id, training_provider_id, type, level, title, description, topics, welding_processes, location, online_url, external_registration_url, starts_at, ends_at, duration_text, capacity, price_text, published_at, created_at, training_providers(id, name, location, logo_url)",
      { count: "exact" },
    )
    .eq("status", "published")
    .neq("type", "sector_event")
    .order("starts_at", { ascending: true, nullsFirst: false })
    .order("published_at", { ascending: false, nullsFirst: false })
    .order("id", { ascending: true })
    .limit(100);

  if (filters.query) {
    const like = normalizeLike(filters.query);
    query = query.or(
      `title.ilike.${like},description.ilike.${like},location.ilike.${like},duration_text.ilike.${like},price_text.ilike.${like}`,
    );
  }

  if (filters.type) {
    query = query.in("type", [filters.type].flat());
  }

  if (filters.level) {
    query = query.in("level", [filters.level].flat());
  }

  if (filters.location) {
    query = query.ilike("location", normalizeLike(filters.location));
  }

  if (filters.process) {
    query = query.contains("welding_processes", [filters.process]);
  }

  if (filters.topic) {
    query = query.contains("topics", [filters.topic]);
  }

  const { data, error } = await query;

  if (error) throw new Error(error.message);

  const providerFilter = filters.provider?.toLowerCase();
  const items = ((data ?? []) as Array<
    Omit<AcademyItem, "provider"> & {
      training_providers: TrainingProviderSummary | null;
    }
  >)
    .map<AcademyItem>((row) => ({
      ...row,
      provider: row.training_providers,
    }))
    .filter((item) =>
      providerFilter ? item.provider?.name.toLowerCase().includes(providerFilter) : true,
    );

  return {
    items:await withCatalogMetadata(supabase,items),
    totalCount: items.length,
  };
}

export async function getEventsListing(
  supabase: SupabaseClient<Database>,
  filters: EventFilters,
): Promise<EventsListingResult> {
  let query = supabase
    .from("course_events")
    .select(
      "id, training_provider_id, type, level, title, description, topics, welding_processes, location, online_url, external_registration_url, starts_at, ends_at, duration_text, capacity, price_text, published_at, created_at, training_providers(id, name, location, logo_url)" + (eventCoversEnabled() ? ", cover_path" : ""),
      { count: "exact" },
    )
    .eq("status", "published")
    .eq("type", "sector_event")
    .or(`ends_at.gt.${new Date().toISOString()},and(ends_at.is.null,starts_at.gt.${new Date().toISOString()}),and(ends_at.is.null,starts_at.is.null)`)
    .order("starts_at", { ascending: true, nullsFirst: false })
    .order("published_at", { ascending: false, nullsFirst: false })
    .limit(100);

  if (filters.query) {
    const like = normalizeLike(filters.query);
    query = query.or(
      `title.ilike.${like},description.ilike.${like},location.ilike.${like},duration_text.ilike.${like},price_text.ilike.${like}`,
    );
  }

  if (filters.location) {
    query = query.ilike("location", normalizeLike(filters.location));
  }

  if (filters.topic) {
    query = query.contains("topics", [filters.topic]);
  }

  const { data, error } = await query;

  if (error) throw new Error(error.message);

  const items = ((data ?? []) as Array<
    Omit<AcademyItem, "provider"> & {
      training_providers: TrainingProviderSummary | null;
    }
  >).map<AcademyItem>((row) => ({
    ...row,
    provider: row.training_providers,
  })).filter((item) => {
    if (filters.mode === "virtual") return Boolean(item.online_url) || item.location === "Online";
    if (filters.mode === "in_person") return !item.online_url && item.location !== "Online";
    return true;
  });

  return {
    items,
    totalCount: items.length,
  };
}

export async function getPublishedAcademyItemById(
  supabase: SupabaseClient<Database>,
  courseEventId: string,
  options: { courseMetadata?: boolean; eventMetadata?: boolean; eventCover?: boolean; eventContent?: boolean; eventProgram?: boolean; eventAddress?: boolean; eventPlatform?: boolean } = {},
) {
  const { data, error } = await supabase
    .from("course_events")
    .select(
      "id, training_provider_id, type, level, title, description, agenda, topics, welding_processes, location, online_url, external_registration_url, recording_url, starts_at, ends_at, duration_text, capacity, price_text, published_at, created_at, training_providers(id, name, location, description, website_url, contact_email, logo_url)" + (options.eventMetadata ? ", companies(id,name,location,description,website_url,contact_email,logo_url)" : "") + (options.courseMetadata ? ", course_roles, course_language" + (academyCatalogEnabled() ? ", course_instructor" : "") : "") + (options.eventMetadata ? ", event_country, event_city, event_language" : "") + (options.eventCover ? ", cover_path" : "") + (options.eventContent ? ", audience_roles, expectations" : "") + (options.eventProgram ? ", agenda_days, speakers" : "") + (options.eventAddress ? ", event_address" : "") + (options.eventPlatform ? ", event_platform" : ""),
    )
    .eq("id", courseEventId)
    .eq("status", "published")
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) return null;

  const row = data as Omit<AcademyDetail, "provider"> & {
    training_providers: TrainingProviderDetail | null;
    companies?: TrainingProviderDetail | null;
  };

  return {
    ...row,
    provider: row.training_providers ?? row.companies ?? null,
  } satisfies AcademyDetail;
}

export async function getSavedCourseEventForCurrentUser(
  supabase: SupabaseClient<Database>,
  courseEventId: string,
  profileId?: string | null,
) {
  if (!profileId) return null;

  const { data, error } = await supabase
    .from("saved_items")
    .select("id")
    .eq("profile_id", profileId)
    .eq("item_type", "course_event")
    .eq("course_event_id", courseEventId)
    .maybeSingle();

  if (error) throw new Error(error.message);

  return data as Pick<Tables<"saved_items">, "id"> | null;
}

export async function getCourseEventInterestForCurrentUser(
  supabase: SupabaseClient<Database>,
  courseEventId: string,
  profileId?: string | null,
) {
  if (!profileId) return null;

  const { data, error } = await supabase
    .from("course_event_interests")
    .select("id, created_at")
    .eq("profile_id", profileId)
    .eq("course_event_id", courseEventId)
    .maybeSingle();

  if (error) throw new Error(error.message);

  return data as Pick<Tables<"course_event_interests">, "created_at" | "id"> | null;
}
