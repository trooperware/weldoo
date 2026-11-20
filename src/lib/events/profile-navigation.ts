import { eventReturnHref } from "@/lib/events/filters";
import { parseProfileTabSelection, profileTabHref } from "@/lib/profile/tabs";

// A return URL restores navigation only; it never authorizes private activity.
export function eventProfileReturn(value: string | string[] | undefined, ownProfileHref?: string | null) {
  if (typeof value !== "string" || value.length > 1600 || !ownProfileHref || !value.startsWith("/") || value.startsWith("//")) return null;
  try {
    const url = new URL(value, "https://weldoo.invalid");
    if (url.origin !== "https://weldoo.invalid" || url.pathname !== ownProfileHref || url.hash || url.searchParams.get("tab") !== "events") return null;
    const params: Record<string, string> = {};
    for (const key of url.searchParams.keys()) {
      if (!["tab", "createdPage", "interestedPage", "savedPage"].includes(key) || url.searchParams.getAll(key).length !== 1) return null;
      const raw = url.searchParams.get(key)!;
      if (key !== "tab" && !/^[1-9]\d{0,3}$/.test(raw)) return null;
      params[key] = raw;
    }
    return profileTabHref(ownProfileHref, parseProfileTabSelection(params));
  } catch { return null; }
}

export function eventDetailNavigation(value: string | string[] | undefined, ownProfileHref?: string | null) {
  const profile = eventProfileReturn(value, ownProfileHref);
  return profile ? { href: profile, label: "Back to My Events" } : { href: eventReturnHref(value), label: "Back to Events" };
}
