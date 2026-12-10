import type { AcademyItem } from "@/lib/academy/queries";

function validDate(value: string | null) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

// No event time zone is stored yet. UTC keeps server and browser dates identical.
export function getEventDatePresentation(startValue: string | null, endValue: string | null) {
  const start = validDate(startValue);
  const end = validDate(endValue);
  if (!start) return { label: "Date TBC", day: "--", month: "TBC" };
  const compact = (date: Date) => new Intl.DateTimeFormat("en-GB", {
    day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC",
  }).format(date).replaceAll("/", ".");
  const first = compact(start);
  const last = end && end > start ? compact(new Date(end.getTime() - 1)) : first;
  return {
    label: first === last ? first : `${first} – ${last}`,
    day: new Intl.DateTimeFormat("en", { day: "2-digit", timeZone: "UTC" }).format(start),
    month: new Intl.DateTimeFormat("en", { month: "short", timeZone: "UTC" }).format(start),
  };
}

export function isVirtualEvent(item: Pick<AcademyItem, "online_url" | "location">) {
  return Boolean(item.online_url?.trim()) || item.location === "Online";
}

export function getEventLocation(item: Pick<AcademyItem, "online_url" | "location"> & { provider: {location?:string|null}|null }) {
  return isVirtualEvent(item) ? "Online" : item.location?.trim() || item.provider?.location?.trim() || "Location TBC";
}

const eventArtworkThemes = [
  { accent: "var(--torch-sky)", badge: "var(--torch-indigo)", glow: "var(--torch-mint)", start: "var(--torch-ink)", stop: "var(--torch-night)" },
  { accent: "var(--torch-star)", badge: "var(--torch-sky)", glow: "var(--torch-sky)", start: "var(--torch-ink)", stop: "var(--torch-night)" },
  { accent: "var(--torch-mint)", badge: "var(--torch-mint)", glow: "var(--torch-indigo)", start: "var(--torch-ink)", stop: "var(--torch-ink)" },
  { accent: "var(--torch-peri)", badge: "var(--torch-peri)", glow: "var(--torch-offer)", start: "var(--torch-ink)", stop: "var(--torch-night)" },
  { accent: "var(--torch-sky)", badge: "var(--torch-sky)", glow: "var(--torch-mint)", start: "var(--torch-night)", stop: "var(--torch-success-ink)" },
  { accent: "var(--torch-mint)", badge: "var(--torch-mint)", glow: "var(--torch-star)", start: "var(--torch-ink)", stop: "var(--torch-night)" },
];

export function getEventArtworkTheme(id: string) {
  const index = Array.from(id).reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return eventArtworkThemes[index % eventArtworkThemes.length];
}
