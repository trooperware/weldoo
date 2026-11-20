import { eventCoverHref } from "@/lib/events/covers";
import { getEventDatePresentation, getEventLocation, isVirtualEvent } from "@/lib/events/presentation";
import type { AcademyItem } from "@/lib/academy/queries";
export function eventFeedSharingEnabled() { return process.env.WELDOO_EVENT_FEED_SHARING_V23_ENABLED === "true"; }
export type SharedEventPreview = { id: string; title: string; format: string; dates: string; location: string; price: string | null; cover: string | null };
export function sharedEventPreview(item: Pick<AcademyItem, "id"|"title"|"online_url"|"location"|"starts_at"|"ends_at"|"price_text"|"cover_path"> & Partial<Pick<AcademyItem,"provider">>): SharedEventPreview {
  return { id: item.id, title: item.title, format: isVirtualEvent(item) ? "Virtual" : "In person", dates: getEventDatePresentation(item.starts_at,item.ends_at).label, location: getEventLocation({...item,provider:item.provider ?? null}), price: item.price_text, cover: eventCoverHref(item.cover_path) ?? null };
}
