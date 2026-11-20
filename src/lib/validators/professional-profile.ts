import { z } from "zod";

import { getFieldErrors, type AuthFieldErrors } from "@/lib/validators/auth";
import { PROFESSIONAL_ROLES, SKILL_GROUPS } from "@/lib/constants/profile-skills";

const optionalText = (max = 500) =>
  z.preprocess(
    (value) => (value === null || value === "" ? undefined : value),
    z.string().trim().max(max).optional(),
  );

const optionalUrl = z.preprocess(
  (value) => (value === null || value === "" ? undefined : value),
  z.url("Enter a valid URL.").optional(),
);

const optionalInteger = z.preprocess((value) => {
  if (value === null || value === "") return undefined;
  if (typeof value === "string") return Number(value);
  return value;
}, z.number().int().min(0).max(80).optional());

const commaList = z.preprocess((value) => {
  if (typeof value !== "string") return [];
  if (value.trim().startsWith("[")) {
    try { return JSON.parse(value); } catch { return value; }
  }
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}, z.array(z.string().min(1)).max(24));

const jsonField = (value: unknown) => {
  if (value === null || value === undefined) return undefined;
  if (typeof value !== "string") return value;
  try { return JSON.parse(value); } catch { return value; }
};

export const skillDeclarationsSchema = z.array(z.object({
  group: z.enum(SKILL_GROUPS),
  value: z.string().trim().min(1).max(500),
  skill: z.boolean(),
  certification: z.boolean(),
}).strict()).max(120).superRefine((items, ctx) => {
  const seen = new Set<string>();
  for (const item of items) {
    const key = JSON.stringify([item.group, item.value]);
    if (seen.has(key) || (!item.skill && !item.certification)) ctx.addIssue({ code: "custom", message: "Each item must be unique and declare a skill or certification." });
    seen.add(key);
  }
  for (const group of SKILL_GROUPS) {
    if (items.filter((item) => item.group === group).length > 24) ctx.addIssue({ code: "custom", message: "Select at most 24 items per category." });
  }
});

const professionalRolesSchema = z.array(z.enum(PROFESSIONAL_ROLES.map((role) => role.value))).max(10).refine((roles) => new Set(roles).size === roles.length, "Select each role once.");

export const professionalProfileSchema = z.object({
  avatarUrl: optionalUrl,
  bio: optionalText(3000),
  certifications: commaList,
  coverUrl: optionalUrl,
  displayName: z.string().trim().min(2, "Enter a display name.").max(120),
  headline: optionalText(180),
  location: optionalText(160),
  materials: commaList,
  positions: commaList,
  professionalRoles: z.preprocess(jsonField, professionalRolesSchema.optional()),
  skillDeclarations: z.preprocess(jsonField, skillDeclarationsSchema.optional()),
  travelAvailability: z.preprocess((value) => value === "on", z.boolean()),
  websiteUrl: optionalUrl,
  weldingProcesses: commaList,
  workPreferences: commaList,
  yearsExperience: optionalInteger,
  availability: z.enum(["available", "open_to_opportunities", "not_available"]),
});

export type ProfessionalProfileFieldErrors = AuthFieldErrors;

export function getProfessionalProfileFieldErrors(
  error: z.ZodError,
): ProfessionalProfileFieldErrors {
  return getFieldErrors(error);
}
