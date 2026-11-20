"use client";

import { eventCoverHref } from "@/lib/events/covers";
import Link from "next/link";
import { useId } from "react";

import { PublicProfileImage } from "@/components/profile/public-profile-image";
import { eventDetailHref } from "@/lib/events/filters";
import { getEventDatePresentation, getEventLocation, isVirtualEvent } from "@/lib/events/presentation";
import { EmptyState } from "@/components/ui";
import type { AcademyItem } from "@/lib/academy/queries";

function CalendarIcon({ className = "h-3 w-3" }: { className?: string }) {
  return (
    <svg aria-hidden="true" className={className} fill="none" viewBox="0 0 24 24">
      <rect height="18" rx="2" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" width="18" x="3" y="4" />
      <line stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" x1="16" x2="16" y1="2" y2="6" />
      <line stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" x1="8" x2="8" y1="2" y2="6" />
      <line stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" x1="3" x2="21" y1="10" y2="10" />
    </svg>
  );
}

function LocationIcon({ className = "h-3 w-3" }: { className?: string }) {
  return (
    <svg aria-hidden="true" className={className} fill="none" viewBox="0 0 24 24">
      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0Z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
      <circle cx="12" cy="10" r="3" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
    </svg>
  );
}

function PeopleIcon({ className = "h-3 w-3" }: { className?: string }) {
  return (
    <svg aria-hidden="true" className={className} fill="none" viewBox="0 0 24 24">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
      <circle cx="12" cy="7" r="4" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
    </svg>
  );
}

function MonitorIcon({ className = "h-3 w-3" }: { className?: string }) {
  return (
    <svg aria-hidden="true" className={className} fill="none" viewBox="0 0 24 24">
      <rect height="14" rx="2" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" width="20" x="2" y="3" />
      <path d="M8 21h8M12 17v4" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
    </svg>
  );
}

function ExternalLinkIcon({ className = "h-3 w-3" }: { className?: string }) {
  return (
    <svg aria-hidden="true" className={className} fill="none" viewBox="0 0 24 24">
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
      <polyline points="15 3 21 3 21 9" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
      <line stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" x1="10" x2="21" y1="14" y2="3" />
    </svg>
  );
}

const eventArtworkThemes = [
  { accent: "var(--torch-sky)", badge: "var(--torch-indigo)", glow: "var(--torch-mint)", start: "var(--torch-ink)", stop: "var(--torch-night)" },
  { accent: "var(--torch-star)", badge: "var(--torch-star)", glow: "var(--torch-sky)", start: "var(--torch-ink)", stop: "var(--torch-night)" },
  { accent: "var(--torch-mint)", badge: "var(--torch-mint)", glow: "var(--torch-indigo)", start: "var(--torch-ink)", stop: "var(--torch-ink)" },
  { accent: "var(--torch-peri)", badge: "var(--torch-peri)", glow: "var(--torch-offer)", start: "var(--torch-ink)", stop: "var(--torch-night)" },
  { accent: "var(--torch-sky)", badge: "var(--torch-sky)", glow: "var(--torch-mint)", start: "var(--torch-night)", stop: "var(--torch-success-ink)" },
  { accent: "var(--torch-mint)", badge: "var(--torch-mint)", glow: "var(--torch-star)", start: "var(--torch-ink)", stop: "var(--torch-night)" },
];

function EventArtwork({ index, title,compact=false }: { index: number; title: string;compact?:boolean }) {
  const theme = eventArtworkThemes[index % eventArtworkThemes.length];
  const gradientId = useId();
  const label = title.split(":")[0]?.slice(0, 26) || "Weldoo Event";

  return (
    <svg aria-hidden="true" className={"h-full w-full "+(compact?"torch-mobile:absolute torch-mobile:left-1/2 torch-mobile:top-0 torch-mobile:h-full torch-mobile:w-auto torch-mobile:-translate-x-1/2":"")} preserveAspectRatio="xMidYMid slice" viewBox="0 0 480 300" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id={gradientId} x1="0%" x2="100%" y1="0%" y2="100%">
          <stop offset="0%" stopColor={theme.start} />
          <stop offset="100%" stopColor={theme.stop} />
        </linearGradient>
      </defs>
      <rect fill={`url(#${gradientId})`} height="300" width="480" />
      <circle cx="430" cy="42" fill={theme.glow} opacity=".12" r="140" />
      <circle cx="105" cy="220" fill={theme.accent} opacity=".08" r="150" />
      <rect fill="var(--torch-white)" fillOpacity=".04" height="160" rx="12" stroke={theme.accent} strokeOpacity=".2" strokeWidth="1" width="320" x="80" y="70" />
      <text className="torch-mobile:hidden" fill={theme.accent} fillOpacity=".72" fontFamily="Albert Sans, sans-serif" fontSize="var(--torch-fs-section-title)" fontWeight="800" textAnchor="middle" x="240" y="120">
        {label}
      </text>
      <rect fill="var(--torch-white)" height="6" opacity=".18" rx="3" width="205" x="138" y="145" />
      <rect fill="var(--torch-white)" height="6" opacity=".12" rx="3" width="155" x="162" y="164" />
      <rect fill={theme.accent} fillOpacity=".16" height="46" rx="23" width="46" x="354" y="204" />
    </svg>
  );
}


export function EventCard({ item, returnHref,compact=false }: { item: AcademyItem; returnHref?: string;compact?:boolean }) {
  const index = Array.from(item.id).reduce((sum, char) => sum + char.charCodeAt(0), 0);
  const location = getEventLocation(item);
  const { label: dateLabel } = getEventDatePresentation(item.starts_at, item.ends_at);
  const isVirtual = isVirtualEvent(item);

  return (
    <article aria-label={item.title} className={"group relative flex min-w-0 flex-col overflow-hidden rounded-torch-lg border border-weldoo-border-light bg-white shadow-weldoo-sm torch-mobile:shadow-none transition torch-wide:motion-safe:hover:-translate-y-1 hover:border-[var(--torch-border-strong)] torch-wide:hover:shadow-torch-lg torch-mobile:rounded-torch-lg torch-mobile:border-0 "+(compact?"torch-mobile:flex-row torch-mobile:items-center torch-mobile:gap-torch-12 torch-mobile:p-torch-12":"")}>
      <div className={"relative h-[var(--torch-event-image)] overflow-hidden bg-weldoo-bg-strong "+(compact?"torch-mobile:h-[72px] torch-mobile:w-[72px] torch-mobile:shrink-0 torch-mobile:rounded-xl torch-mobile:aspect-auto":"")}>
        <PublicProfileImage className="h-full w-full object-cover" src={eventCoverHref(item.cover_path)} fallback={<EventArtwork compact={compact} index={index} title={item.title} />}/>
        <span className={"absolute left-3 top-3 inline-flex h-6 items-center gap-torch-4 rounded-full px-torch-10 text-size-badge font-bold tracking-[0.04em] backdrop-blur "+(compact?"torch-mobile:hidden ":"torch-mobile:left-3.5 torch-mobile:top-3.5 torch-mobile:h-7 torch-mobile:text-xs ")+(isVirtual?"bg-weldoo-indigo/85 text-white":"bg-[var(--torch-mint)]/90 text-torch-ink")}>
          {isVirtual?<MonitorIcon/>:<PeopleIcon/>}{isVirtual?"Virtual":"In person"}
        </span>
      </div>

      <div className={"flex min-w-0 flex-1 flex-col gap-torch-10 px-torch-16 py-torch-14 pb-torch-16 "+(compact?"torch-mobile:gap-torch-2 torch-mobile:p-0":"torch-mobile:gap-torch-8")}>
        <div className={"flex items-center gap-torch-4 text-size-caption text-weldoo-muted "+(compact?"torch-mobile:text-size-meta":"torch-mobile:text-size-ui")}>
          <CalendarIcon className="h-[13px] w-[13px] shrink-0" />
          <span className="min-w-0 [overflow-wrap:anywhere]">{dateLabel}</span>
        </div>
        <h2 className={"text-size-body font-bold leading-torch-1-4 tracking-[-0.1px] text-weldoo-ink [overflow-wrap:anywhere] "+(compact?"torch-mobile:order-first torch-mobile:text-size-body torch-mobile:leading-torch-1-4":"torch-mobile:text-size-body torch-mobile:font-bold torch-mobile:leading-torch-1-2")}>
          <Link prefetch={false} className="after:absolute after:inset-0 after:rounded-inherit hover:text-weldoo-indigo focus-visible:after:outline-2 focus-visible:after:outline-weldoo-indigo" href={eventDetailHref(item.id, returnHref)}>{item.title}</Link>
        </h2>

        <div className={"flex min-w-0 items-start gap-torch-4 text-size-caption text-weldoo-slate "+(compact?"torch-mobile:text-size-meta torch-mobile:[&>svg]:hidden":"rounded-torch-pill bg-torch-bg px-torch-8 py-torch-6 torch-mobile:text-size-ui")}>
          <LocationIcon className="mt-torch-2 h-3 w-3 shrink-0"/>
          <span className="min-w-0 [overflow-wrap:anywhere]">{location}</span>
        </div>

        <Link prefetch={false}
          aria-label={`View details: ${item.title}`}
          className={"relative z-torch-raised mt-auto inline-flex min-h-11 items-center justify-center gap-torch-6 rounded-full border-[1.5px] border-weldoo-border bg-white px-torch-16 text-size-meta font-semibold tracking-[-0.01em] text-weldoo-slate transition hover:border-weldoo-indigo hover:bg-weldoo-indigo/[0.04] hover:text-weldoo-indigo "+(compact?"torch-mobile:hidden":"torch-mobile:rounded-torch-cta torch-mobile:border-weldoo-indigo torch-mobile:bg-weldoo-indigo torch-mobile:text-size-ui torch-mobile:font-semibold torch-mobile:text-white torch-mobile:hover:bg-weldoo-indigo torch-mobile:hover:text-white torch-mobile:[&>svg]:hidden")}
          href={eventDetailHref(item.id, returnHref)}
        >
          <ExternalLinkIcon />
          View details
        </Link>
      </div>
    </article>
  );
}

export function EventsListing({ items, returnHref }: { items: AcademyItem[]; returnHref?: string }) {
  return items.length ? (
    <section aria-label="Events" className="grid grid-cols-2 gap-torch-12 px-torch-16 torch-wide:gap-torch-16 torch-wide:px-0 torch-desktop:grid-cols-3">
      {items.map((item) => <EventCard item={item} key={item.id} returnHref={returnHref} />)}
    </section>
  ) : (
    <section className="rounded-torch-lg border border-weldoo-border-light bg-white p-torch-24 shadow-weldoo-sm">
      <EmptyState variant="no-results" description="Try fewer words or remove a filter." title="No events match your search" />
    </section>
  );
}
