import {LocalEventDate} from './local-event-date';
import Link from "next/link";
import { PublicProfileImage } from "@/components/profile/public-profile-image";
import type { SharedEventPreview } from "@/lib/events/feed-sharing";
export function EventFeedPreview({ event, linked = true }: { event: SharedEventPreview | null; linked?: boolean }) {
  if (!event) return <p className="mt-torch-12 rounded-xl border border-weldoo-border-light bg-weldoo-bg p-torch-14 text-sm text-weldoo-muted">Event unavailable.</p>;
  const content=<>{event.cover ? <div className="mb-torch-10 h-[120px] overflow-hidden rounded-lg"><PublicProfileImage className="h-full w-full object-cover" src={event.cover} fallback={null}/></div> : null}<p className="mb-torch-4 text-size-meta font-bold text-weldoo-indigo">{event.format}</p><p className="mb-torch-6 text-size-body font-extrabold text-weldoo-ink [overflow-wrap:anywhere]">{event.title}</p><div className="space-y-torch-4 text-size-meta text-weldoo-muted"><p>{event.start!==undefined?<LocalEventDate start={event.start} end={event.end}/>:event.dates}</p><p className="[overflow-wrap:anywhere]">{event.location}</p>{event.price ? <p>{event.price}</p> : null}</div></>;
  const className="mt-torch-12 block min-w-0 rounded-xl border border-weldoo-border-light bg-[var(--torch-bg)] p-torch-14";
  return linked ? <Link className={className+" hover:border-weldoo-indigo"} href={`/events/${event.id}`}>{content}</Link> : <div className={className}>{content}</div>;
}
