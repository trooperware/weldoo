import { featureEnabled } from "@/lib/features";
import { countryLabel } from "@/lib/events/filters";
import { isVirtualEvent } from "@/lib/events/presentation";

export function eventLocationEnabled() { return featureEnabled("EVENT_LOCATION_V21"); }
export type EventAddressData = { event_address?: string | null };
export type EventMapLocation = { address?: string | null; city?: string | null; country?: string | null };
export function eventHasOnlineLocation(location?: string | null, onlineUrl?: string | null) {
  return isVirtualEvent({ location: location ?? null, online_url: onlineUrl ?? null });
}
export function eventAddressLine({ address, city, country }: EventMapLocation) {
  return [address?.trim(), city?.trim(), country?.trim() ? countryLabel(country.trim()) : ""].filter(Boolean).join(", ");
}
export function eventMapHref(value: EventMapLocation) {
  const query = eventAddressLine(value);
  if (!query) return null;
  const url = new URL("https://www.google.com/maps/search/");
  url.searchParams.set("api", "1"); url.searchParams.set("query", query);
  return url.href.length <= 2048 ? url.href : null;
}
