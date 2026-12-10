'use client';
import {useViewerZone} from '@/components/app/viewer-zone';
import Link from "next/link";
import {eventCoverHref} from "@/lib/events/covers";
import {academyDetailHref} from "@/lib/academy/navigation";
import type {AcademyItem} from "@/lib/academy/queries";
const levelLabels: Record<string, string> = {
  advanced: "Advanced",
  basic: "Basic",
  intermediate: "Intermediate",
};

const typeBadgeLabels: Record<string, string> = {
  in_person_course: "In person",
  online_course: "Online training",
  sector_event: "Sector event",
  webinar: "Webinar",
  workshop: "Workshop",
};

function formatDate(value: string | null,timeZone:string) {
  if (!value || Number.isNaN(new Date(value).getTime())) return "Date TBC";

  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone,
  }).format(new Date(value));
}

function AcademyTypeIcon({
  className = "h-3 w-3",
  type,
}: {
  className?: string;
  type: AcademyItem["type"] | "in_person";
}) {
  if (type === "online_course") {
    return (
      <svg aria-hidden="true" className={className} fill="none" viewBox="0 0 24 24">
        <rect height="14" rx="2" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" width="20" x="2" y="3" />
        <path d="M8 21h8M12 17v4" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
      </svg>
    );
  }

  if (type === "webinar") {
    return (
      <svg aria-hidden="true" className={className} fill="none" viewBox="0 0 24 24">
        <path d="m23 7-7 5 7 5V7Z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
        <rect height="14" rx="2" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" width="15" x="1" y="5" />
      </svg>
    );
  }

  return (
    <svg aria-hidden="true" className={className} fill="none" viewBox="0 0 24 24">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
      <circle cx="9" cy="7" r="4" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
    </svg>
  );
}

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

function ClockIcon({ className = "h-3 w-3" }: { className?: string }) {
  return (
    <svg aria-hidden="true" className={className} fill="none" viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
      <path d="M12 6v6l4 2" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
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

function PlayIcon({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg aria-hidden="true" className={className} fill="none" viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
      <path d="m10 8 6 4-6 4V8Z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
    </svg>
  );
}

function courseTone(type: AcademyItem["type"]) {
  if (type === "webinar") {
    return {
      badge: "bg-[var(--torch-sky)]/85 text-white",
      gradient: "from-[var(--torch-night)] to-[var(--torch-success-ink)]",
      label: "WEBINAR",
    };
  }

  if (type === "online_course") {
    return {
      badge: "bg-weldoo-indigo/85 text-white",
      gradient: "from-[var(--torch-night)] to-weldoo-indigo",
      label: "ONLINE TRAINING",
    };
  }

  return {
    badge: "bg-[var(--torch-mint)]/90 text-torch-success-ink",
    gradient: "from-[var(--torch-ink)] to-[var(--torch-night)]",
    label: type === "sector_event" ? "SECTOR EVENT" : "IN PERSON",
  };
}

function levelTone(level: AcademyItem["level"]) {
  if (level === "advanced") return "bg-[var(--torch-offer)]/90 text-white";
  if (level === "intermediate") return "bg-[var(--torch-star)]/90 text-[#5a3200]";
  return "border border-white/40 bg-white/90 text-weldoo-slate";
}

export function AcademyCard({ item, returnHref, v23=false }: { item: AcademyItem; returnHref:string; v23?:boolean }) {
  const isOnline = item.type === "online_course" || item.type === "webinar";
  const primaryLocation = isOnline ? "Online" : item.location ?? item.provider?.location ?? "Location TBC";
  const tone = courseTone(item.type);
  const metaIcon = item.type === "webinar" ? <CalendarIcon /> : isOnline ? <AcademyTypeIcon type="in_person" /> : <LocationIcon />;
  const zone=useViewerZone();
  const metaText = item.type === "webinar" ? formatDate(item.starts_at,zone) : item.type === "online_course" && item.enrolled_count !== undefined ? `${item.enrolled_count.toLocaleString("en")} enrolled` : primaryLocation;
  const cover = eventCoverHref(item.cover_path);

  return (
    <article className={`${v23?"v23-academy-card ":""}relative group min-w-0 flex flex-col overflow-hidden rounded-lg torch-wide:rounded-torch-lg border border-weldoo-border-light bg-white shadow-weldoo-sm transition hover:-translate-y-1 hover:border-[var(--torch-border-strong)] hover:shadow-torch-lg`}>
      <div className={`${v23?"v23-academy-cover ":""}relative aspect-video shrink-0 overflow-hidden bg-gradient-to-br ${tone.gradient}`}>
        <svg aria-hidden="true" className="absolute inset-0 h-full w-full" viewBox="0 0 480 270" fill="none">
          <circle cx="380" cy="40" r="120" fill="white" opacity=".04"/>
          <rect x="40" y="50" width="280" height="170" rx="10" fill="white" fillOpacity=".04" stroke="white" strokeOpacity=".08"/>
          <text className="torch-mobile:hidden" x="180" y="120" textAnchor="middle" fontFamily="inherit" fontSize="var(--torch-fs-ui)" fontWeight="700" fill="white" fillOpacity=".5">{tone.label}</text>
          <rect x="56" y="134" width="200" height="5" rx="3" fill="white" opacity=".18"/>
          <rect x="56" y="148" width="160" height="5" rx="3" fill="white" opacity=".12"/>
        </svg>
        {cover ? /* eslint-disable-next-line @next/next/no-img-element -- Authenticated immutable cover endpoint. */
          <img src={cover} alt="" className="absolute inset-0 h-full w-full object-cover"/> : null}
        <div className={`${v23?"v23-academy-badges ":""}absolute inset-x-2 top-2 flex flex-wrap items-start justify-between gap-torch-4 torch-wide:inset-x-3 torch-wide:top-3`}>
          <span className={`${v23?"v23-academy-type ":""}inline-flex min-h-6 max-w-full items-center gap-torch-4 rounded-full px-torch-8 py-torch-4 text-size-badge font-bold leading-torch-1-4 tracking-[0.04em] backdrop-blur ${tone.badge}`}><AcademyTypeIcon className="h-[11px] w-[11px] shrink-0" type={item.type}/>{typeBadgeLabels[item.type]}</span>
          {item.level ? <span className={`${v23?"v23-academy-level ":""}inline-flex min-h-[22px] max-w-full items-center rounded-full px-torch-8 py-torch-4 text-size-badge font-bold uppercase leading-torch-1-4 tracking-[0.05em] ${levelTone(item.level)}`}>{levelLabels[item.level]}</span> : null}
        </div>
      </div>

      <div className={`${v23?"v23-academy-body ":""}flex flex-1 flex-col gap-torch-8 px-torch-12 py-torch-12 torch-wide:px-[18px] torch-wide:pt-torch-16 torch-wide:pb-[18px]`}>
        <h2 className="text-[14.5px] font-bold leading-[1.35] tracking-[-0.1px] text-weldoo-ink [overflow-wrap:anywhere]">
          <Link prefetch={false} className="after:absolute after:inset-0 after:z-0 focus-visible:outline-2 focus-visible:outline-weldoo-indigo" href={academyDetailHref(item.id,returnHref)}>{item.title}</Link>
        </h2>
        <p className="line-clamp-2 [overflow-wrap:anywhere] text-size-meta leading-torch-1-6 text-weldoo-muted">
          {item.description}
        </p>
        {typeof item.rating==='number'?<div aria-label={`Rated ${item.rating.toFixed(1)} out of 5`} className="flex items-center gap-torch-4 text-xs"><span aria-hidden="true" className="text-sm tracking-[1px] text-amber-500">{Array.from({length:5},(_,i)=>i<Math.round(item.rating!)?'★':'☆').join('')}</span><span className="font-bold">{item.rating.toFixed(1)}</span></div>:null}
        <div className="mt-auto flex flex-wrap items-start gap-x-torch-12 gap-y-torch-4 border-t border-weldoo-border-light pt-torch-10">
          {item.duration_text ? (
            <span className="flex min-w-0 items-start gap-torch-4 text-size-caption [overflow-wrap:anywhere] text-weldoo-muted">
              <ClockIcon className="mt-torch-2 h-3 w-3 shrink-0"/>
              {item.duration_text}
            </span>
          ) : null}
          <span className="flex min-w-0 items-start gap-torch-4 text-size-caption text-weldoo-muted">
            {metaIcon}
            <span className="min-w-0 [overflow-wrap:anywhere]">{metaText}</span>
          </span>
        </div>
        <Link prefetch={false}
          className="relative z-torch-raised mt-torch-6 flex min-h-11 torch-wide:min-h-[38px] w-full items-center justify-center gap-torch-6 rounded-full border-[1.5px] border-weldoo-border bg-white text-[13px] font-semibold tracking-[-0.01em] text-weldoo-slate transition hover:border-weldoo-indigo hover:bg-weldoo-indigo/[0.04] hover:text-weldoo-indigo hover:shadow-torch-ring"
          data-premium={item.type==="online_course"?"course":undefined} aria-label={`View course: ${item.title}`}
          href={academyDetailHref(item.id,returnHref)}
        >
          <PlayIcon />
          View course
        </Link>
      </div>
    </article>
  );
}

