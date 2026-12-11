import { featureEnabled } from "@/lib/features";
import { eventCoverHref } from "@/lib/events/covers";
import { getEventDatePresentation, getEventLocation, isVirtualEvent } from "@/lib/events/presentation";
import type { AcademyItem } from "@/lib/academy/queries";
export function eventFeedSharingEnabled() { return featureEnabled("EVENT_FEED_SHARING_V23"); }
export type SharedEventPreview = { id: string; title: string; format: string; start?:string|null;end?:string|null; dates: string; location: string; price: string | null; cover: string | null };
export function sharedEventPreview(item: Pick<AcademyItem, "id"|"title"|"online_url"|"location"|"starts_at"|"ends_at"|"price_text"|"cover_path"> & Partial<Pick<AcademyItem,"provider">>,zone="UTC"): SharedEventPreview {
  return { start:item.starts_at,end:item.ends_at,id: item.id, title: item.title, format: isVirtualEvent(item) ? "Virtual" : "In person", dates: getEventDatePresentation(item.starts_at,item.ends_at,zone).label, location: getEventLocation({...item,provider:item.provider ?? null}), price: item.price_text, cover: eventCoverHref(item.cover_path) ?? null };
}
