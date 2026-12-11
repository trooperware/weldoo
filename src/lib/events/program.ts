import { featureEnabled } from "@/lib/features";
import { EVENT_SPEAKER_PHOTO_PATH } from "@/lib/events/speaker-photos";
import { z } from "zod";

export const EVENT_AGENDA_DAY_LIMIT = 14;
export const EVENT_SPEAKER_LIMIT = 24;
export function eventProgramEnabled() { return featureEnabled("EVENT_PROGRAM_V21"); }
function jsonRows(value: unknown) {
  if (value == null || value === "") return [];
  if (typeof value !== "string" || value.length > 100000) return value;
  try { return JSON.parse(value) as unknown; } catch { return value; }
}
export function eventAgendaDetailsEnabled() { return featureEnabled("EVENT_AGENDA_V23"); }
const agendaTime = z.string().trim().refine(value => !value || /^([01]\d|2[0-3]):[0-5]\d$/.test(value), "Use a valid time (HH:MM).");
const instant=z.string().datetime().optional();
export const agendaSlotSchema = z.strictObject({
  startUtc:instant, endUtc:instant,
  startTime: agendaTime, endTime: agendaTime,
  description: z.string().trim().max(2000).optional(),
});
export type AgendaSlot = z.infer<typeof agendaSlotSchema>;
const day = z.strictObject({
  startUtc:instant, endUtc:instant,
  slots: z.array(agendaSlotSchema).min(1).optional(),
  title: z.string().trim().min(1, "Give every agenda day a title, or remove the empty day.").max(180, "Day titles must be 180 characters or less."),
  timeRange: z.string().trim().max(80, "Time ranges must be 80 characters or less."),
  startTime: agendaTime.optional(),
  endTime: agendaTime.optional(),
  description: z.string().trim().max(2000, "Session descriptions must be 2000 characters or less.").optional(),
});
const speaker = z.strictObject({
  photoPath: z.string().regex(EVENT_SPEAKER_PHOTO_PATH).optional(),
  name: z.string().trim().min(1, "Give every speaker a name, or remove the empty speaker.").max(120, "Speaker names must be 120 characters or less."),
  role: z.string().trim().max(180, "Speaker roles must be 180 characters or less."),
});
export const eventAgendaDaysSchema = z.preprocess(jsonRows, z.array(day).max(EVENT_AGENDA_DAY_LIMIT, "Use up to 14 agenda days."));
export const eventSpeakersSchema = z.preprocess(jsonRows, z.array(speaker).max(EVENT_SPEAKER_LIMIT, "Use up to 24 speakers."));
export type EventAgendaDay = z.infer<typeof day>;
export type EventSpeaker = z.infer<typeof speaker>;
export type EventProgram = { agenda_days?: EventAgendaDay[]; speakers?: EventSpeaker[] };
export function speakerInitials(name: string) {
  return name.trim().split(/\s+/u).filter(Boolean).slice(0, 2).map(word => Array.from(word)[0]).join("").toLocaleUpperCase("en").slice(0, 4) || "?";
}

export function eventProgramError(issue: { path: PropertyKey[]; message: string }) {
  const [field, index] = issue.path;
  return typeof index === "number" && (field === "agendaDays" || field === "speakers") ? `${field === "agendaDays" ? "Day" : "Speaker"} ${index + 1}: ${issue.message}` : issue.message;
}

export function hasAgendaDetails(days: EventAgendaDay[]) {
  return days.some(day => ["startTime","endTime","description","slots"].some(key => key in day));
}
export function agendaDayTimes(day: EventAgendaDay) {
  const legacy=day.timeRange.match(/^((?:[01][0-9]|2[0-3]):[0-5][0-9])\s*[–—-]\s*((?:[01][0-9]|2[0-3]):[0-5][0-9])(?:\s*UTC)?$/);
  return {startTime:day.startTime ?? legacy?.[1] ?? "",endTime:day.endTime ?? legacy?.[2] ?? ""};
}
export function agendaDayTimeRange(day: EventAgendaDay) {
  return day.startTime !== undefined || day.endTime !== undefined ? [day.startTime,day.endTime].filter(Boolean).join(" – ") : day.timeRange;
}
