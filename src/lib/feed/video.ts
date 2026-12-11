import { featureEnabled } from "@/lib/features";
export const POST_VIDEO_BUCKET = "post-videos";
export const POST_VIDEO_MAX_BYTES = 10 * 1024 * 1024;
export const POST_VIDEO_TYPES: Record<string, string> = {
  "video/mp4": "mp4", "video/quicktime": "mov", "video/webm": "webm",
  "video/x-msvideo": "avi", "video/ogg": "ogv", "video/mpeg": "mpeg",
};
export function feedVideoEnabled() { return featureEnabled("FEED_VIDEO_V23"); }
export function feedVideoColumns(columns: string) { return columns + (feedVideoEnabled() ? ", video_path" : ""); }
export function postVideoUrl(path?: string | null) { return path ? `/api/feed/video?path=${encodeURIComponent(path)}` : undefined; }
export function isPostVideoPath(path: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(mp4|mov|webm|avi|ogv|mpeg)$/i.test(path);
}
export function videoContainerMatches(bytes: Uint8Array, mime: string) {
  const ascii = (start: number, end: number) => String.fromCharCode(...bytes.slice(start, end));
  if (bytes.length < 12) return false;
  if (mime === "video/mp4" || mime === "video/quicktime") return ascii(4, 8) === "ftyp" || (mime === "video/quicktime" && ["moov", "mdat", "wide", "free"].includes(ascii(4, 8)));
  if (mime === "video/webm") return bytes.slice(0, 4).every((n, i) => n === [0x1a, 0x45, 0xdf, 0xa3][i]);
  if (mime === "video/x-msvideo") return ascii(0, 4) === "RIFF" && ascii(8, 12) === "AVI ";
  if (mime === "video/ogg") return ascii(0, 4) === "OggS";
  if (mime === "video/mpeg") return bytes[0] === 0 && bytes[1] === 0 && bytes[2] === 1 && [0xba, 0xb3].includes(bytes[3]);
  return false;
}
