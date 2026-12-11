/**
 * Every feature below is part of the app and is on by default: a deployment
 * needs no configuration to show them. In an emergency, switch one off without
 * touching the code by listing it in WELDOO_DISABLED_FEATURES (comma-separated,
 * e.g. "MARKETPLACE_V23,FEED_VIDEO_V23") and redeploying.
 *
 * Outside production builds a WELDOO_<name>_ENABLED variable still wins, and the
 * test runner sets WELDOO_FEATURES_DEFAULT=off: the rollout tests build their
 * databases one migration at a time and turn on only what they cover.
 */
export const FEATURES = [
  "ACADEMY_CATALOG_V23",
  "ACADEMY_DISCOVERY_V21",
  "ACTIVITY_REACTIONS_V23",
  "EVENTS_DISCOVERY_V21",
  "EVENT_AGENDA_V23",
  "EVENT_CONTENT_V21",
  "EVENT_COVERS_V21",
  "EVENT_FEED_SHARING_V23",
  "EVENT_LOCATION_V21",
  "EVENT_PLATFORM_V21",
  "EVENT_PROGRAM_V21",
  "EVENT_SPEAKER_PHOTOS_V23",
  "EVENT_VISIBILITY_V23",
  "FEED_REPOSTS_V23",
  "FEED_VIDEO_V23",
  "JOBS_DISCOVERY_V21",
  "JOBS_SALARY_V21",
  "JOBS_TECHNICAL_V21",
  "JOB_APPLICANTS_V23",
  "JOB_ATTACHMENTS_V23",
  "JOB_FEED_V23",
  "JOB_FORM_V23",
  "JOB_VISIBILITY_V23",
  "MARKETPLACE_V23",
  "MESSAGE_PREFERENCES_V23",
  "NETWORK_MUTUALS_V21",
  "ORGANISATION_PROFILE_V21",
  "ORGANISATION_SECTIONS_V23",
  "PROFILE_COVER_V23",
  "PROFILE_EDUCATION_V23",
  "PROFILE_EXPERIENCE_V23",
  "PROFILE_PHOTO_V23",
  "PROFILE_SECTIONS_V23",
  "PROFILE_SKILLS_V21",
  "PROFILE_STATUS_V23",
] as const;

export type Feature = (typeof FEATURES)[number];

export function featureEnabled(feature: Feature): boolean {
  if (process.env.NODE_ENV !== "production") {
    const override = process.env[`WELDOO_${feature}_ENABLED`];
    if (override !== undefined) return override === "true";
    if (process.env.WELDOO_FEATURES_DEFAULT === "off") return false;
  }
  return !(process.env.WELDOO_DISABLED_FEATURES ?? "").split(",").some((name) => name.trim() === feature);
}
