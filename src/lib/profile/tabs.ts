import { parseActivitySelection, type ActivityFilter } from "@/lib/activity/selection";
export const PROFILE_TABS = [
  { value: "about", label: "About" },
  { value: "activity", label: "Activity" },
  { value: "people", label: "People" },
  { value: "jobs", label: "Jobs" },
  { value: "events", label: "Events" },
  { value: "courses", label: "Courses" },
] as const;

export type ProfileTab = (typeof PROFILE_TABS)[number]["value"];
export type ProfileTabSearchParams = Record<string, string | string[] | undefined>;
export const PROFILE_SECTION_KEYS = ["people", "applied", "savedJobs", "createdJobs", "interested", "saved", "created", "enrolled"] as const;
export type ProfileSectionKey = (typeof PROFILE_SECTION_KEYS)[number];
export type ProfileTabSelection = { tab: ProfileTab; pages: Partial<Record<ProfileSectionKey, number>>; activity?: {filter:ActivityFilter;page:number;invalid:boolean} };
export const PROFILE_TAB_PAGE_SIZE = 20;

export function parseProfileTabSelection(params: ProfileTabSearchParams): ProfileTabSelection {
  const tab = PROFILE_TABS.find((item) => item.value === params.tab)?.value ?? "about";
  const pages: ProfileTabSelection["pages"] = {};
  for (const key of PROFILE_SECTION_KEYS) {
    const value = params[`${key}Page`];
    if (typeof value === "string" && /^[1-9]\d{0,3}$/.test(value)) pages[key] = Number(value);
  }
  return { tab, pages, ...(tab==="activity"?{activity:parseActivitySelection({filter:params.activityFilter,page:params.activityPage})}:{}) };
}

export function profileTabHref(baseHref: string, selection: ProfileTabSelection) {
  const [pathname, initialQuery] = baseHref.split("?");
  const params = new URLSearchParams(initialQuery);
  if (selection.tab !== "about") params.set("tab", selection.tab);
  for (const key of PROFILE_SECTION_KEYS) {
    const page = selection.pages[key];
    if (page && page > 1) params.set(`${key}Page`, String(page));
  }
  if(selection.tab==="activity"&&selection.activity){if(selection.activity.filter!=="posts")params.set("activityFilter",selection.activity.filter);if(selection.activity.page>1)params.set("activityPage",String(selection.activity.page));}
  return params.size ? `${pathname}?${params}` : pathname;
}
