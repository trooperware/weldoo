import { featureEnabled } from "@/lib/features";
import { PROFESSIONAL_ROLES } from "@/lib/constants/profile-skills";
export const ACADEMY_PAGE_SIZE = 12;
export const COURSE_LANGUAGES = ["en", "es", "fr", "de", "it", "pt"] as const;
export const COURSE_ROLES = PROFESSIONAL_ROLES;
export function academyDiscoveryEnabled() { return featureEnabled("ACADEMY_DISCOVERY_V21"); }
export function courseLanguageLabel(code: string) { return ({en:"English",es:"Spanish",fr:"French",de:"German",it:"Italian",pt:"Portuguese"} as Record<string,string>)[code] ?? code; }
export function academyDate(value: unknown): string | undefined {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value < "1900-01-01" || value > "2100-12-31") return undefined;
  const date = new Date(value + "T00:00:00Z");
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0,10) === value ? value : undefined;
}
