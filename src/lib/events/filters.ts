import { EVENT_COUNTRY_NAMES, EVENT_LANGUAGE_NAMES } from "@/lib/events/catalog";
export type EventDiscoveryFilters = {
  query?: string; location?: string; topic?: string;
  mode?: "in_person" | "virtual";
  country?: string; city?: string; language?: string;
  from?: string; to?: string;
};
export type EventSelection = { filters: EventDiscoveryFilters; view: "grid" | "calendar"; month: string; page: number; invalid: boolean };
export const EVENT_PAGE_SIZE = 12;
export const COUNTRY_CODES = "AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW".split(" ");
export const EVENT_LANGUAGES = ["en", "es", "fr", "de", "it", "pt", "nl", "ca", "pl", "ar", "zh", "ja", "ko", "tr", "uk", "sv", "da", "no", "fi", "cs", "ro", "hu", "el", "he", "hi", "id", "vi", "th", "ru", "bg", "sk", "sl", "hr", "sr", "et", "lv", "lt"];
export function eventsDiscoveryEnabled() { return process.env.WELDOO_EVENTS_DISCOVERY_V21_ENABLED === "true"; }
export function isDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value < "1900-01-01" || value > "2100-12-31") return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}
export function currentMonth(now = new Date()) { return now.toISOString().slice(0, 7); }
export function parseEventSelection(params: Record<string, string | string[] | undefined>, now = new Date()): EventSelection {
  let invalid = false;
  const read = (key: string, max = 120) => {
    const raw = params[key];
    if (raw === undefined || raw === "") return undefined;
    if (typeof raw !== "string" || raw.length > max || /[\u0000-\u001f]/.test(raw)) { invalid = true; return undefined; }
    return raw.trim() || undefined;
  };
  const mode = read("mode"), view = read("view"), month = read("month"), page = read("page"), from = read("from"), to = read("to");
  const country = read("country"), language = read("language");
  if (mode && !["in_person", "virtual"].includes(mode)) invalid = true;
  if (view && !["grid", "calendar"].includes(view)) invalid = true;
  if (month && !isDate(`${month}-01`)) invalid = true;
  if (from && !isDate(from) || to && !isDate(to) || from && to && from > to) invalid = true;
  if (page && (!/^[1-9]\d{0,4}$/.test(page) || Number(page) > 10000)) invalid = true;
  if (country && !COUNTRY_CODES.includes(country)) invalid = true;
  if (language && !EVENT_LANGUAGES.includes(language)) invalid = true;
  const filters: EventDiscoveryFilters = {query:read("q"),location:read("location",180),topic:read("topic",100),city:read("city",120),country,language,from,to,mode:mode as EventDiscoveryFilters["mode"]};
  return { filters, view: view === "calendar" ? "calendar" : "grid", month: month && isDate(`${month}-01`) ? month : currentMonth(now), page: page && /^[1-9]\d{0,4}$/.test(page) ? Math.min(Number(page),10000) : 1, invalid };
}
export function eventDiscoveryHref(selection: Pick<EventSelection,"filters"|"view"|"month"|"page">) {
  const params = new URLSearchParams();
  const f = selection.filters;
  for (const [key,value] of Object.entries({q:f.query,mode:f.mode,from:f.from,to:f.to,country:f.country,city:f.city,language:f.language,location:f.location,topic:f.topic})) if(value) params.set(key,value);
  if(selection.view === "calendar") params.set("view","calendar");
  // Retain the selected month when switching to the grid and back.
  params.set("month",selection.month);
  if(selection.page > 1) params.set("page",String(selection.page));
  return `/events?${params}`;
}
export function shiftMonth(month: string, offset: number) {
  const date = new Date(`${month}-01T00:00:00Z`); date.setUTCMonth(date.getUTCMonth()+offset);
  return date.toISOString().slice(0,7);
}
export function countryLabel(code: string) { return EVENT_COUNTRY_NAMES[code] ?? code; }
export function languageLabel(code: string) { return EVENT_LANGUAGE_NAMES[code] ?? code; }

export function eventDetailHref(id: string, returnHref?: string) {
  return `/events/${id}${returnHref ? `?returnTo=${encodeURIComponent(returnHref)}` : ""}`;
}
export function eventCreateHref(returnHref?: string) {
  return `/events/create${returnHref ? `?returnTo=${encodeURIComponent(returnHref)}` : ""}`;
}
export function eventReturnHref(value: string | string[] | undefined) {
  if (typeof value !== "string" || value.length > 2400) return "/events";
  try {
    const url = new URL(value, "https://weldoo.invalid");
    if (url.origin !== "https://weldoo.invalid" || url.pathname !== "/events" || url.hash) return "/events";
    const params: Record<string,string|string[]> = {};
    for (const key of url.searchParams.keys()) { const values=url.searchParams.getAll(key); params[key]=values.length>1?values:values[0]; }
    const selection=parseEventSelection(params);
    return selection.invalid?"/events":eventDiscoveryHref(selection);
  } catch { return "/events"; }
}
