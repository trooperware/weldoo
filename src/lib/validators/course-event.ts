import { COURSE_LANGUAGES } from "@/lib/academy/discovery";
import { EVENT_PLATFORMS } from "@/lib/events/platform";
import { eventHasOnlineLocation } from "@/lib/events/location";
import { eventAgendaDaysSchema, eventSpeakersSchema, eventProgramError } from "@/lib/events/program";
import { eventAudienceSchema, eventExpectationsSchema } from "@/lib/events/content";
import { z } from "zod";
import { EVENT_COVER_PATH } from "@/lib/events/covers";
import { COUNTRY_CODES, EVENT_LANGUAGES } from "@/lib/events/filters";

import type { Enums } from "@/types/database";

const courseTypes = [
  "online_course",
  "webinar",
  "in_person_course",
  "workshop",
  "sector_event",
] as const;
const courseLevels = ["basic", "intermediate", "advanced"] as const;
const statuses = ["draft", "published"] as const;

function emptyToUndefined(value: unknown) {
  if (value == null) return undefined;
  if (typeof value !== "string") return value;
  const trimmed = value.trim();
  return trimmed.length ? trimmed : undefined;
}

function stringList(value: unknown) {
  if (value == null) return [];
  if (typeof value !== "string") return value;
  return value
    .split(/[\n,]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function optionalInteger(value: unknown) {
  const normalized = emptyToUndefined(value);
  if (typeof normalized !== "string") return normalized;
  return /^\d+$/.test(normalized) ? Number(normalized) : normalized;
}

function optionalDate(value: unknown) {
  const normalized = emptyToUndefined(value);
  if (typeof normalized !== "string") return normalized;
  // Current editors send absolute instants. Older API callers used UTC for offset-free values.
  if (!z.iso.datetime({ offset: true, local: true }).safeParse(normalized).success) return normalized;
  const date = new Date(/[Zz]$|[+-]\d{2}:\d{2}$/.test(normalized) ? normalized : normalized + "Z");
  return Number.isNaN(date.getTime()) ? normalized : date.toISOString();
}

const publicUrl = (message: string) => z.string().url(message).max(500).refine(value => {
  try { const url = new URL(value); return ["https:", "http:"].includes(url.protocol) && !url.username && !url.password; }
  catch { return false; }
}, "Use an http or https URL without embedded credentials.");

export const courseEventFormSchema = z
  .object({
    agendaDays: eventAgendaDaysSchema,
    speakers: eventSpeakersSchema,
    audienceRoles: eventAudienceSchema,
    courseRoles: eventAudienceSchema,
    courseLanguage: z.preprocess(emptyToUndefined, z.enum(COURSE_LANGUAGES).optional()),
    expectations: eventExpectationsSchema,
    agenda: z.preprocess(
      emptyToUndefined,
      z.string().max(10000, "Agenda is too long.").optional(),
    ),
    coverPath: z.preprocess(emptyToUndefined, z.string().regex(EVENT_COVER_PATH, "Choose an uploaded event cover.").optional()),
    capacity: z.preprocess(
      optionalInteger,
      z.number().int().min(1, "Capacity must be at least 1.").max(2147483647).optional(),
    ),
    courseEventId: z.preprocess(emptyToUndefined, z.string().uuid().optional()),
    expectedStatus: z.preprocess(emptyToUndefined, z.enum(["draft", "published", "closed", "archived"]).optional()),
    description: z
      .string()
      .trim()
      .min(20, "Description must be at least 20 characters.")
      .max(10000, "Description is too long."),
    durationText: z.preprocess(
      emptyToUndefined,
      z.string().max(80, "Duration is too long.").optional(),
    ),
    eventPlatform: z.preprocess(emptyToUndefined, z.enum(EVENT_PLATFORMS).optional()),
    eventAddress: z.preprocess(emptyToUndefined, z.string().max(240, "Address must be 240 characters or less.").refine(value => !Array.from(value).some(char => char.charCodeAt(0) < 32 || char.charCodeAt(0) === 127), "Use a single-line street address.").optional()),
    eventCountry: z.preprocess(emptyToUndefined, z.enum(COUNTRY_CODES).optional()),
    eventCity: z.preprocess(emptyToUndefined, z.string().max(120, "City is too long.").optional()),
    eventLanguage: z.preprocess(emptyToUndefined, z.enum(EVENT_LANGUAGES).optional()),
    endsAt: z.preprocess(optionalDate, z.string().datetime().optional()),
    externalRegistrationUrl: z.preprocess(
      emptyToUndefined,
      publicUrl("Use a valid registration URL.").optional(),
    ),
    level: z.preprocess(emptyToUndefined, z.enum(courseLevels).optional()),
    location: z.preprocess(
      emptyToUndefined,
      z.string().max(180, "Location is too long.").optional(),
    ),
    onlineUrl: z.preprocess(
      emptyToUndefined,
      publicUrl("Use a valid online URL.").optional(),
    ),
    priceText: z.preprocess(
      emptyToUndefined,
      z.string().max(80, "Price text is too long.").optional(),
    ),
    recordingUrl: z.preprocess(
      emptyToUndefined,
      publicUrl("Use a valid recording URL.").optional(),
    ),
    startsAt: z.preprocess(optionalDate, z.string().datetime().optional()),
    status: z.enum(statuses).default("draft"),
    title: z
      .string()
      .trim()
      .min(3, "Title must be at least 3 characters.")
      .max(180, "Title is too long."),
    topics: z.preprocess(stringList, z.array(z.string().max(100)).max(24)),
    type: z.enum(courseTypes),
    weldingProcesses: z.preprocess(
      stringList,
      z.array(z.string().max(100)).max(24),
    ),
  })
  .superRefine((data, ctx) => {
    if (data.type === "sector_event" && (data.courseRoles.length || data.courseLanguage)) ctx.addIssue({code:"custom",path:["courseRoles"],message:"Course roles and language are for courses only."});
    if (data.eventPlatform) {
      if (data.onlineUrl && /\s/.test(data.onlineUrl)) ctx.addIssue({ code: "custom", path: ["onlineUrl"], message: "Use a meeting URL without spaces or line breaks." });
      if (data.type !== "sector_event" || !eventHasOnlineLocation(data.location, data.onlineUrl)) ctx.addIssue({ code: "custom", path: ["eventPlatform"], message: "Choose a platform for a virtual event only." });
      if (data.status === "published" && !data.onlineUrl) ctx.addIssue({ code: "custom", path: ["onlineUrl"], message: "Add a meeting URL before publishing a virtual event." });
    }
    if (data.eventAddress && eventHasOnlineLocation(data.location, data.onlineUrl)) ctx.addIssue({ code: "custom", path: ["eventAddress"], message: "Street addresses are for in-person events. Clear the address for an online event." });
    if (data.startsAt && data.endsAt && new Date(data.startsAt) > new Date(data.endsAt)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "End date cannot be before start date.",
        path: ["endsAt"],
      });
    }
  });

export type CourseEventFormData = z.infer<typeof courseEventFormSchema>;

export type CourseEventFieldErrors = Partial<Record<keyof CourseEventFormData, string>>;

export function getCourseEventFieldErrors(
  error: z.ZodError<CourseEventFormData>,
): CourseEventFieldErrors {
  const fieldErrors = error.flatten().fieldErrors;

  const result = Object.fromEntries(
    Object.entries(fieldErrors)
      .map(([key, messages]) => [key, messages?.[0]])
      .filter((entry): entry is [keyof CourseEventFormData, string] =>
        Boolean(entry[1]),
      ),
  ) as CourseEventFieldErrors;
  for (const field of ["agendaDays", "speakers"] as const) {
    const issue = error.issues.find(issue => issue.path[0] === field);
    if (issue) result[field] = eventProgramError(issue);
  }
  return result;
}

export type CourseEventStatusIntent = Enums<"publication_status">;
