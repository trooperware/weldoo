import { featureEnabled } from "@/lib/features";
export const EVENT_COVER_BUCKET = "event-covers";
export const EVENT_COVER_MAX_BYTES = 3 * 1024 * 1024;
export const EVENT_COVER_TYPES = ["image/jpeg", "image/png", "image/webp"];
const uuid = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
export const EVENT_COVER_PATH = new RegExp(`^${uuid}/${uuid}\\.webp$`);
export function eventCoversEnabled() { return featureEnabled("EVENT_COVERS_V21"); }
export function eventCoverHref(path?: string | null) { return path && EVENT_COVER_PATH.test(path) ? `/api/events/covers/${path}` : undefined; }
