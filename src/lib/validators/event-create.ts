import { eventProgramError } from "@/lib/events/program";
import { z } from "zod";

import { isDate } from "@/lib/events/filters";
import { courseEventFormSchema } from "@/lib/validators/course-event";

const shared = courseEventFormSchema.shape;
const date = z.string().trim().default("").refine(value => !value || isDate(value), "Use a valid date between 1900 and 2100.");
const time = z.string().trim().default("").refine(value => !value || /^([01]\d|2[0-3]):[0-5]\d$/.test(value), "Use a valid time (HH:MM).");

function timestamps(data: { startDate: string; startTime: string; endDate: string; endTime: string }) {
  const end = data.endDate || (data.startDate && data.endTime ? data.startDate : "");
  return {
    startsAt: data.startDate ? `${data.startDate}T${data.startTime || "00:00"}:00.000Z` : null,
    endsAt: end ? `${end}T${data.endTime || "00:00"}:00.000Z` : null,
  };
}

export const eventCreateSchema = z.strictObject({
  agendaDays: shared.agendaDays,
  speakers: shared.speakers,
  audienceRoles: shared.audienceRoles,
  expectations: shared.expectations,
  coverPath: shared.coverPath,
  mode: z.enum(["in_person", "virtual"]),
  title: shared.title,
  description: shared.description,
  topics: shared.topics,
  weldingProcesses: shared.weldingProcesses,
  startDate: date,
  startTime: time,
  endDate: date,
  endTime: time,
  capacity: shared.capacity,
  priceText: shared.priceText,
  location: shared.location,
  eventPlatform: shared.eventPlatform,
  eventAddress: shared.eventAddress,
  eventCountry: shared.eventCountry,
  eventCity: shared.eventCity,
  eventLanguage: shared.eventLanguage,
  onlineUrl: shared.onlineUrl,
  externalRegistrationUrl: shared.externalRegistrationUrl,
  agenda: shared.agenda,
  status: z.enum(["draft", "published"]),
}).superRefine((data, ctx) => {
  const issue = (field: string, message: string) => ctx.addIssue({ code: "custom", path: [field], message });
  if (data.eventPlatform && data.onlineUrl && /\s/.test(data.onlineUrl)) issue("onlineUrl", "Use a meeting URL without spaces or line breaks.");
  if (data.mode !== "virtual" && data.eventPlatform) issue("eventPlatform", "Choose a platform for a virtual event only.");
  if (data.mode === "virtual" && data.eventAddress) issue("eventAddress", "Street addresses are for in-person events.");
  if (data.status === "published" && !data.startDate) issue("startDate", "Choose a start date before publishing.");
  if (data.endDate && !data.startDate) issue("startDate", "Choose a start date before setting the end date.");
  const dates = timestamps(data);
  if (dates.startsAt && dates.endsAt && dates.endsAt < dates.startsAt)
    issue(data.endDate && data.endDate !== data.startDate ? "endDate" : "endTime", "The end must be on or after the start.");
  if (data.mode === "virtual" && data.status === "published" && !data.onlineUrl)
    issue("onlineUrl", "Add a meeting URL before publishing a virtual event.");
  if (data.mode === "in_person" && data.onlineUrl) issue("onlineUrl", "Choose Virtual to add a meeting URL.");
  if (data.mode === "in_person" && data.location === "Online") issue("location", "Choose Virtual for an online event.");
});

export const EVENT_CREATE_FIELDS = Object.keys(eventCreateSchema.shape) as Array<keyof typeof eventCreateSchema.shape>;
export type EventCreateField = typeof EVENT_CREATE_FIELDS[number];
export type EventCreateValues = Record<EventCreateField, string>;
export type EventCreateFieldErrors = Partial<Record<EventCreateField, string>>;

export function eventCreateErrors(error: z.ZodError): EventCreateFieldErrors {
  const errors: EventCreateFieldErrors = {};
  for (const issue of error.issues) {
    const key = issue.path[0];
    if (typeof key === "string" && (EVENT_CREATE_FIELDS as string[]).includes(key) && !errors[key as EventCreateField]) errors[key as EventCreateField] = eventProgramError(issue);
  }
  return errors;
}

export function eventCreatePayload(data: z.infer<typeof eventCreateSchema>, metadataEnabled: boolean, coverEnabled = false, contentEnabled = false, programEnabled = false, locationEnabled = false, platformEnabled = false) {
  const dates = timestamps(data);
  return {
    ...(platformEnabled ? { event_platform: data.mode === "virtual" ? data.eventPlatform ?? null : null } : {}),
    ...(locationEnabled ? { event_address: data.mode === "in_person" ? data.eventAddress ?? null : null } : {}),
    ...(programEnabled ? { agenda_days: data.agendaDays, speakers: data.speakers } : {}),
    ...(contentEnabled ? { audience_roles: data.audienceRoles, expectations: data.expectations } : {}),
    ...(coverEnabled ? { cover_path: data.coverPath ?? null } : {}),
    type: "sector_event" as const,
    title: data.title,
    description: data.description,
    topics: data.topics,
    welding_processes: data.weldingProcesses,
    starts_at: dates.startsAt,
    ends_at: dates.endsAt,
    capacity: data.capacity ?? null,
    price_text: data.priceText ?? "Free",
    location: data.mode === "virtual" ? "Online" : data.location ?? null,
    online_url: data.mode === "virtual" ? data.onlineUrl ?? null : null,
    external_registration_url: data.externalRegistrationUrl ?? null,
    agenda: data.agenda ?? null,
    status: data.status,
    ...(metadataEnabled ? { event_country: data.mode === "in_person" ? data.eventCountry ?? null : null, event_city: data.mode === "in_person" ? data.eventCity ?? null : null, event_language: data.eventLanguage ?? null } : {}),
  };
}
