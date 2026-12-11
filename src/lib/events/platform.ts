import { featureEnabled } from "@/lib/features";
export const EVENT_PLATFORMS = ["zoom", "meet", "teams", "other"] as const;
export type EventPlatform = typeof EVENT_PLATFORMS[number];
export type EventPlatformData = { event_platform?: EventPlatform | null };

export function eventPlatformEnabled() {
  return featureEnabled("EVENT_PLATFORM_V21");
}

export function eventPlatformLabel(value?: string | null) {
  return ({ zoom: "Zoom", meet: "Google Meet", teams: "Teams", other: "Other" } as Record<string, string>)[value ?? ""] ?? null;
}
