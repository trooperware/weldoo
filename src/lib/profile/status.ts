import { featureEnabled } from "@/lib/features";
export type ProfileCurrentStatus = "none" | "open_to_work" | "hiring";
export function profileStatusEnabled() { return featureEnabled("PROFILE_STATUS_V23"); }
export function profileStatusColumns(columns: string) {
  return profileStatusEnabled() && !columns.split(',').some(column => column.trim() === 'current_status') ? `${columns}, current_status` : columns;
}
export function savedProfileStatus(status?: string | null, availability?: string | null): ProfileCurrentStatus {
  if (status === "none" || status === "hiring" || status === "open_to_work") return status;
  return availability === "open_to_opportunities" ? "open_to_work" : "none";
}
export function profileStatusLabel(status: ProfileCurrentStatus) {
  return status === "open_to_work" ? "Open to work" : status === "hiring" ? "Hiring" : "My current status";
}
