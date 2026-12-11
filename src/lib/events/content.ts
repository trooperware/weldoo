import { featureEnabled } from "@/lib/features";
import { z } from "zod";
import { PROFESSIONAL_ROLES } from "@/lib/constants/profile-skills";

export const EVENT_AUDIENCE_ROLES = PROFESSIONAL_ROLES;
export const EVENT_EXPECTATION_LIMIT = 12;
export const EVENT_EXPECTATION_LENGTH = 300;
export function eventContentEnabled() { return featureEnabled("EVENT_CONTENT_V21"); }

// JSON preserves commas inside expectation sentences. Reject malformed/oversized raw input before parsing.
function jsonList(value: unknown) {
  if (value == null || value === "") return [];
  if (typeof value !== "string" || value.length > 50000) return value;
  try { return JSON.parse(value) as unknown; } catch { return value; }
}
const unique = (values: string[]) => new Set(values).size === values.length;
export const eventAudienceSchema = z.preprocess(jsonList, z.array(z.enum(PROFESSIONAL_ROLES.map(role => role.value))).max(PROFESSIONAL_ROLES.length).refine(unique, "Choose each role once."));
export const eventExpectationsSchema = z.preprocess(jsonList, z.array(z.string().trim().min(1, "Remove empty expectation points.").max(EVENT_EXPECTATION_LENGTH, "Each point must be 300 characters or less.")).max(EVENT_EXPECTATION_LIMIT, "Use up to 12 expectation points.").refine(unique, "Use each expectation point once."));
export type EventContent = { audience_roles?: string[]; expectations?: string[] };
