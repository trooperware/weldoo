import { jobAttachmentsSchema } from "@/lib/jobs/attachments";
import { jobRequirementsSchema, jobProductsSchema } from "@/lib/jobs/form-v23";
import { PROFESSIONAL_ROLES } from "@/lib/constants/profile-skills";
import { isDate } from "@/lib/events/filters";
import { z } from "zod";

import type { Enums } from "@/types/database";

const contractTypes = ["full_time", "part_time", "contract", "temporary", "freelance", "internship"] as const;
const workModes = ["on_site", "hybrid", "remote"] as const;
const statuses = ["draft", "published"] as const;
const applicationModes = ["weldoo", "external", "both"] as const;

function emptyToUndefined(value: unknown) {
  if(value==null)return undefined;
  if (typeof value !== "string") return value;
  const trimmed = value.trim();
  return trimmed.length ? trimmed : undefined;
}

function stringList(value: unknown) {
  if(value==null)return [];
  if (typeof value !== "string") return value;
  if (value.trim().startsWith("[")) { try { return JSON.parse(value); } catch { return value; } }
  return value
    .split(/[\n,]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function technicalList(value: unknown) {
  if (typeof value === "string" && value.trim().startsWith("[")) { try { return JSON.parse(value); } catch { return value; } }
  return stringList(value);
}
const technicalValues = z.preprocess(technicalList, z.array(z.string().trim().min(1).max(120).refine(value => !/[\u0000-\u001f]/.test(value), "Use a single-line value.")).max(24));
function optionalInteger(value: unknown) {
  if(value==null)return undefined;
  if (typeof value !== "string") return value;
  const trimmed = value.trim();
  return trimmed.length ? Number(trimmed) : undefined;
}

const jsonValue = (value: unknown) => { if (value == null) return undefined; if (typeof value !== "string") return value; try { return JSON.parse(value); } catch { return value; } };

export const jobFormSchema = z
  .object({
    formVersion: z.preprocess(emptyToUndefined, z.literal("v23").optional()),
    displayCompanyName: z.preprocess(emptyToUndefined, z.string().trim().min(1).max(200).optional()),
    salaryText: z.preprocess(emptyToUndefined, z.string().trim().max(160).optional()),
    skillRequirements: z.preprocess(jsonValue, jobRequirementsSchema.optional()),
    jobProducts: z.preprocess(jsonValue, jobProductsSchema.optional()),
    attachments: z.preprocess(jsonValue, jobAttachmentsSchema.optional()),
    professionalRoles: z.preprocess(technicalList, z.array(z.enum(PROFESSIONAL_ROLES.map(role => role.value))).max(10)),
    welderTypes: technicalValues,
    weldingPositions: technicalValues,
    inspectionMethods: technicalValues,
    expectedStatus: z.preprocess(emptyToUndefined,z.enum(["draft","published","closed","archived","removed"]).optional()),
    benefits: z.preprocess(stringList, z.array(z.string().max(80)).max(24)),
    applicationDeadline: z.preprocess(
      emptyToUndefined,
      z.string().refine(isDate, "Use a valid date between 1900 and 2100.").optional(),
    ),
    applicationMode: z.enum(applicationModes).default("weldoo"),
    area: z.preprocess(
      emptyToUndefined,
      z.string().max(120, "Area is too long.").optional(),
    ),
    contractType: z.preprocess(
      emptyToUndefined,
      z.enum(contractTypes).optional(),
    ),
    description: z
      .string()
      .trim()
      .min(0)
      .max(10000, "Description is too long."),
    experienceLevel: z.preprocess(
      emptyToUndefined,
      z.string().max(120, "Experience level is too long.").optional(),
    ),
    externalApplyUrl: z.preprocess(
      emptyToUndefined,
      z.string().url("Use a valid URL.").max(500, "URL is too long.").refine(value=>{try{const url=new URL(value);return ["http:","https:"].includes(url.protocol)&&!url.username&&!url.password;}catch{return false;}},"Use an http or https URL without embedded credentials.").optional(),
    ),
    jobId: z.preprocess(emptyToUndefined, z.string().uuid().optional()),
    location: z.preprocess(
      emptyToUndefined,
      z.string().max(160, "Location is too long.").optional(),
    ),
    materials: z.preprocess(stringList, z.array(z.string().max(80)).max(24)),
    requiredCertifications: z.preprocess(
      stringList,
      z.array(z.string().max(100)).max(24),
    ),
    requirements: z.preprocess(
      emptyToUndefined,
      z.string().max(5000, "Requirements are too long.").optional(),
    ),
    responsibilities: z.preprocess(
      emptyToUndefined,
      z.string().max(5000, "Responsibilities are too long.").optional(),
    ),
    salaryPeriod: z.preprocess(emptyToUndefined,z.enum(["hour","month","year"]).optional()),
    salaryCurrency: z.preprocess(
      emptyToUndefined,
      z
        .string()
        .regex(/^[a-zA-Z]{3}$/, "Use a three-letter currency code.")
        .toUpperCase()
        .default("EUR"),
    ),
    salaryMax: z.preprocess(
      optionalInteger,
      z.number().int().min(0, "Salary must be positive.").optional(),
    ),
    salaryMin: z.preprocess(
      optionalInteger,
      z.number().int().min(0, "Salary must be positive.").optional(),
    ),
    salaryVisible: z.preprocess(
      (value) => value === "on" || value === "true",
      z.boolean(),
    ),
    skills: z.preprocess(stringList, z.array(z.string().max(80)).max(24)),
    status: z.enum(statuses).default("draft"),
    title: z
      .string()
      .trim()
      .min(0)
      .max(180, "Title is too long."),
    travelRequired: z.preprocess(
      (value) => value === "on" || value === "true",
      z.boolean(),
    ),
    tools: z.preprocess(stringList, z.array(z.string().max(80)).max(24)),
    weldingProcesses: z.preprocess(
      stringList,
      z.array(z.string().max(80)).max(24),
    ),
    workMode: z.preprocess(emptyToUndefined, z.enum(workModes).optional()),
  })
  .superRefine((data, ctx) => {
    if (data.formVersion !== "v23") {
      if (data.title.length < 3) ctx.addIssue({code:"custom",message:"Title must be at least 3 characters.",path:["title"]});
      if (data.description.length < 20) ctx.addIssue({code:"custom",message:"Description must be at least 20 characters.",path:["description"]});
    } else if (data.status === "published") {
      if (!data.title) ctx.addIssue({code:"custom",message:"Job title is required.",path:["title"]});
      if (!data.description) ctx.addIssue({code:"custom",message:"Job description is required.",path:["description"]});
      if (!data.displayCompanyName) ctx.addIssue({code:"custom",message:"Company is required.",path:["displayCompanyName"]});
      if (!data.location) ctx.addIssue({code:"custom",message:"Location is required.",path:["location"]});
    }
    if (
      data.salaryMin !== undefined &&
      data.salaryMax !== undefined &&
      data.salaryMin > data.salaryMax
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Minimum salary cannot be greater than maximum salary.",
        path: ["salaryMin"],
      });
    }

    if (
      (data.applicationMode === "external" || data.applicationMode === "both") &&
      !data.externalApplyUrl
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "External apply URL is required for this application mode.",
        path: ["externalApplyUrl"],
      });
    }
  });

export type JobFormData = z.infer<typeof jobFormSchema>;

export type JobFieldErrors = Partial<Record<keyof JobFormData, string>>;

export function getJobFieldErrors(error: z.ZodError<JobFormData>): JobFieldErrors {
  const fieldErrors = error.flatten().fieldErrors;

  return Object.fromEntries(
    Object.entries(fieldErrors)
      .map(([key, messages]) => [key, messages?.[0]])
      .filter((entry): entry is [keyof JobFormData, string] => Boolean(entry[1])),
  ) as JobFieldErrors;
}

export type JobStatusIntent = Enums<"publication_status">;
