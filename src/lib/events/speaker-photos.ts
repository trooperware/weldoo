import { featureEnabled } from "@/lib/features";
export const EVENT_SPEAKER_PHOTO_BUCKET = "event-speaker-photos";
export const EVENT_SPEAKER_PHOTO_MAX_BYTES = 3 * 1024 * 1024;
export const EVENT_SPEAKER_PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
const uuid = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
export const EVENT_SPEAKER_PHOTO_PATH = new RegExp(`^${uuid}/${uuid}\\.webp$`);
export function eventSpeakerPhotosEnabled() { return featureEnabled("EVENT_SPEAKER_PHOTOS_V23"); }
export function eventSpeakerPhotoHref(path?: string | null) { return path && EVENT_SPEAKER_PHOTO_PATH.test(path) ? `/api/events/speaker-photos/${path}` : undefined; }
