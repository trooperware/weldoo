import { BUSINESS_TYPES } from "@/lib/constants/organisation-profile";
import { PROFESSIONAL_AVAILABILITY, PROFESSIONAL_ROLES, SKILL_CATALOG, skillDisplayLabel, type SkillGroup } from "@/lib/constants/profile-skills";

export const NETWORK_FILTER_GROUPS = [
  { key: "role", label: "Role", structuredOnly: true },
  { key: "welderType", label: "Type of Welder", skillGroup: "welder_type", structuredOnly: true },
  { key: "position", label: "Welding Positions", skillGroup: "welding_position", structuredOnly: false },
  { key: "material", label: "Welding Materials", skillGroup: "material", structuredOnly: false },
  { key: "inspection", label: "Inspection Methods", skillGroup: "inspection_method", structuredOnly: true },
  { key: "process", label: "Welding Processes", skillGroup: "welding_process", structuredOnly: false },
] as const;

export const NETWORK_ALL_FILTER_GROUPS = [NETWORK_FILTER_GROUPS[0], {key:"businessType",label:"Type of business",structuredOnly:false}, ...NETWORK_FILTER_GROUPS.slice(1)] as const;
export type NetworkFilterKey = (typeof NETWORK_ALL_FILTER_GROUPS)[number]["key"];
export type NetworkProfileType = "professional" | "company" | "training_provider";
export type NetworkDirectoryFilters = {
  businessType?: string[];
  availability?: string;
  experience?: string;
  location?: string;
  process?: string | string[];
  role?: string[];
  welderType?: string[];
  position?: string[];
  material?: string[];
  inspection?: string[];
  query?: string;
  type?: "all" | NetworkProfileType | NetworkProfileType[];
};
export const NETWORK_FILTER_LIMIT = 24;
export const EXPERIENCE_OPTIONS = ["0-2", "3-5", "6-10", "10+"] as const;

export function filterValues(value: string | string[] | undefined): string[] {
  return typeof value === "string" ? [value] : value ?? [];
}

export function filterOptions(key: NetworkFilterKey) {
  if (key === "role") return [...PROFESSIONAL_ROLES];
  if (key === "businessType") return [...BUSINESS_TYPES];
  const group = NETWORK_FILTER_GROUPS.find((entry) => entry.key === key) as { skillGroup: SkillGroup };
  return SKILL_CATALOG[group.skillGroup].values.map((value) => ({ value, label: skillDisplayLabel(group.skillGroup,value) }));
}

// Repeated parameters represent selections; commas inside a saved value stay literal.
export function parseNetworkFilters(params: Record<string, string | string[] | undefined>) {
  let invalid = false;
  function single(key: string, max = 120) {
    const raw = params[key];
    if (raw === undefined) return undefined;
    if (typeof raw !== "string" || raw.length > max || /[\u0000-\u001f]/.test(raw)) { invalid = true; return undefined; }
    return raw.trim() || undefined;
  }
  const filters: NetworkDirectoryFilters = { query: single("q"), location: single("location"), availability: single("availability"), experience: single("experience"), type: "all" };
  const types = [...new Set(filterValues(params.type))].filter(value => value && value !== "all");
  const validTypes = types.filter((value): value is NetworkProfileType => ["professional","company","training_provider"].includes(value));
  if (types.length !== validTypes.length) invalid = true;
  filters.type = validTypes.length > 1 ? validTypes : validTypes[0] ?? "all";
  if (filters.availability && !PROFESSIONAL_AVAILABILITY.some((option) => option.value === filters.availability)) { invalid = true; filters.availability = undefined; }
  if (filters.experience && !EXPERIENCE_OPTIONS.some((option) => option === filters.experience)) { invalid = true; filters.experience = undefined; }
  for (const { key } of NETWORK_ALL_FILTER_GROUPS) {
    const values = filterValues(params[key]);
    if (values.length > NETWORK_FILTER_LIMIT) invalid = true;
    const selected = [...new Set(values.slice(0, NETWORK_FILTER_LIMIT).flatMap((value) => {
      if (typeof value !== "string" || value.length > 500 || /[\u0000-\u001f]/.test(value)) { invalid = true; return []; }
      const trimmed = value.trim();
      if (!trimmed) return [];
      if (key === "role" && !PROFESSIONAL_ROLES.some((role) => role.value === trimmed)) { invalid = true; return []; }
      if (key === "businessType" && !BUSINESS_TYPES.some(option=>option.value===trimmed)) { invalid=true;return []; }
      return [trimmed];
    }))];
    if (selected.length) filters[key] = selected;
  }
  if(filters.role?.length&&filters.businessType?.length)invalid=true;
  return { filters, invalid };
}

export function normalizeNetworkFilters(filters: NetworkDirectoryFilters) {
  return parseNetworkFilters({ ...filters, q: filters.query });
}

export function networkFilterEntries(filters: NetworkDirectoryFilters): [string, string][] {
  const entries: [string, string][] = [];
  if (filters.query) entries.push(["q", filters.query]);
  for (const type of filterValues(filters.type)) if (type !== "all") entries.push(["type",type]);
  for (const key of ["location", "availability", "experience"] as const) if (filters[key]) entries.push([key, filters[key]]);
  for (const { key } of NETWORK_ALL_FILTER_GROUPS) for (const value of filterValues(filters[key])) entries.push([key, value]);
  return entries;
}

export function activeNetworkFilterCount(filters: NetworkDirectoryFilters) {
  return [filters.location, filters.availability, filters.experience].filter(Boolean).length + NETWORK_ALL_FILTER_GROUPS.reduce((total, { key }) => total + filterValues(filters[key]).length, 0);
}

export function hasProfessionalFilters(filters: NetworkDirectoryFilters) {
  return Boolean(filters.availability || filters.experience || NETWORK_FILTER_GROUPS.some(({ key }) => filterValues(filters[key]).length));
}

export function unavailableNetworkFilters(filters: NetworkDirectoryFilters, structuredEnabled: boolean, businessEnabled=false) {
  if(filters.businessType?.length&&(!businessEnabled||hasProfessionalFilters(filters)))return true;
  return !structuredEnabled && NETWORK_FILTER_GROUPS.some(({ key, structuredOnly }) => structuredOnly && filterValues(filters[key]).length > 0);
}
