import {requestZone} from '@/lib/time/request-zone';
import {localAgenda} from '@/lib/time/agenda';
import {courseSchedule} from '@/lib/academy/detail';
import {FreemiumAlternative} from "@/components/plans/freemium";
import { hasEventEnded } from "@/lib/events/expiry";
import { eventFeedSharingEnabled, sharedEventPreview } from "@/lib/events/feed-sharing";
import { EventShareButton } from "@/components/events/event-share-button";
import { eventLocationEnabled, eventAddressLine, eventMapHref } from "@/lib/events/location";
import { EventAgendaSection, EventSpeakersSection } from "@/components/events/event-program-detail";
import { eventCoverHref } from "@/lib/events/covers";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import { CourseSaveButton } from "@/components/academy/course-save-button";
import type { AcademyDetail } from "@/lib/academy/queries";
import { PublicProfileImage } from "@/components/profile/public-profile-image";
import { eventDetailNavigation } from "@/lib/events/profile-navigation";
import { readEventDetail, readEventActionState } from "@/lib/events/detail";
import { eventDetailHref } from "@/lib/events/filters";
import { getEventDatePresentation, getEventLocation, isVirtualEvent } from "@/lib/events/presentation";
import { getAppShellIdentity } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";

type EventDetailPageProps = {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
  params: Promise<{
    courseEventId: string;
  }>;
};

const eventArtworkThemes = [
  { accent: "var(--torch-sky)", badge: "var(--torch-indigo)", glow: "var(--torch-mint)", start: "var(--torch-ink)", stop: "var(--torch-night)" },
  { accent: "var(--torch-star)", badge: "var(--torch-star)", glow: "var(--torch-sky)", start: "var(--torch-ink)", stop: "var(--torch-night)" },
  { accent: "var(--torch-mint)", badge: "var(--torch-mint)", glow: "var(--torch-indigo)", start: "var(--torch-ink)", stop: "var(--torch-ink)" },
  { accent: "var(--torch-peri)", badge: "var(--torch-peri)", glow: "var(--torch-offer)", start: "var(--torch-ink)", stop: "var(--torch-night)" },
  { accent: "var(--torch-sky)", badge: "var(--torch-sky)", glow: "var(--torch-mint)", start: "var(--torch-night)", stop: "var(--torch-success-ink)" },
  { accent: "var(--torch-mint)", badge: "var(--torch-mint)", glow: "var(--torch-star)", start: "var(--torch-ink)", stop: "var(--torch-night)" },
];

export async function generateMetadata({ params }: EventDetailPageProps): Promise<Metadata> {
  try {
    const item = await readEventDetail((await params).courseEventId);
    return item ? {title:`${item.title} | Weldoo Events`,description:item.description} : {title:"Event | Weldoo"};
  } catch { return {title:"Event | Weldoo"}; }
}

function getArtworkTheme(item: AcademyDetail) {
  const seed = item.id.split("").reduce((total, char) => total + char.charCodeAt(0), 0);
  return eventArtworkThemes[seed % eventArtworkThemes.length];
}

function getTags(item: AcademyDetail) {
  return [...new Set([...item.welding_processes, ...item.topics])];
}

function EventArtwork({ item }: { item: AcademyDetail }) {
  const theme = getArtworkTheme(item);
  const label = item.title.split(":")[0]?.slice(0, 30) || "Weldoo Event";

  return (
    <svg aria-hidden="true" className="block h-full w-full" preserveAspectRatio="xMidYMid slice" viewBox="0 0 960 320" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="event-detail-gradient" x1="0%" x2="100%" y1="0%" y2="100%">
          <stop offset="0%" stopColor={theme.start} />
          <stop offset="100%" stopColor={theme.stop} />
        </linearGradient>
      </defs>
      <rect fill="url(#event-detail-gradient)" height="320" width="960" />
      <circle cx="800" cy="65" fill={theme.glow} opacity=".14" r="240" />
      <circle cx="160" cy="260" fill={theme.accent} opacity=".09" r="190" />
      <rect fill="var(--torch-white)" fillOpacity=".04" height="150" rx="14" stroke={theme.accent} strokeOpacity=".2" strokeWidth="1" width="420" x="92" y="82" />
      <text className="hidden torch-desktop:block" fill={theme.accent} fillOpacity=".74" fontFamily="Albert Sans, sans-serif" fontSize="28" fontWeight="800" textAnchor="middle" x="302" y="138">
        {label}
      </text>
      <rect fill="var(--torch-white)" height="7" opacity=".18" rx="3.5" width="255" x="176" y="165" />
      <rect fill="var(--torch-white)" height="7" opacity=".12" rx="3.5" width="195" x="206" y="188" />
      <rect fill={theme.accent} fillOpacity=".16" height="72" rx="36" width="72" x="740" y="202" />
    </svg>
  );
}

function IconCalendar({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg aria-hidden="true" className={className} fill="none" viewBox="0 0 24 24">
      <rect height="18" rx="2" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" width="18" x="3" y="4" />
      <line stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" x1="16" x2="16" y1="2" y2="6" />
      <line stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" x1="8" x2="8" y1="2" y2="6" />
      <line stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" x1="3" x2="21" y1="10" y2="10" />
    </svg>
  );
}

function IconLocation({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg aria-hidden="true" className={className} fill="none" viewBox="0 0 24 24">
      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0Z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
      <circle cx="12" cy="10" r="3" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
    </svg>
  );
}

function IconPerson({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg aria-hidden="true" className={className} fill="none" viewBox="0 0 24 24">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
      <circle cx="12" cy="7" r="4" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
    </svg>
  );
}

function IconMonitor({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg aria-hidden="true" className={className} fill="none" viewBox="0 0 24 24">
      <rect height="14" rx="2" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" width="20" x="2" y="3" />
      <path d="M8 21h8M12 17v4" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
    </svg>
  );
}

function IconExternal({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg aria-hidden="true" className={className} fill="none" viewBox="0 0 24 24">
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
      <path d="M15 3h6v6" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
      <path d="m10 14 11-11" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
    </svg>
  );
}

function InfoRow({ icon, label, value }: { icon: ReactNode; label: string; value: ReactNode }) {
  return (
    <div className="flex items-start gap-torch-12 text-size-ui text-weldoo-ink">
      <span className="mt-torch-2 flex h-4 w-4 shrink-0 items-center justify-center text-weldoo-muted">
        {icon}
      </span>
      <div className="min-w-0 [overflow-wrap:anywhere]">
        <dt className="mb-torch-2 text-size-badge font-bold uppercase tracking-[0.06em] text-weldoo-muted">
          {label}
        </dt>
        <dd className="font-medium leading-torch-1-4">{value}</dd>
      </div>
    </div>
  );
}

function HeroMeta({ children, icon }: { children: ReactNode; icon: ReactNode }) {
  return (
    <span className="inline-flex min-w-0 items-start gap-torch-6 text-[14.3px] text-white/85 [overflow-wrap:anywhere]">
      {icon}
      <span className="min-w-0">{children}</span>
    </span>
  );
}

export default async function EventDetailPage({ params, searchParams }: EventDetailPageProps) {
  const requestedReturn = (await searchParams)?.returnTo;
  const { courseEventId } = await params;
  const auth = await getAppShellIdentity();
  const navigation = eventDetailNavigation(requestedReturn, auth?.status === "active" && auth.onboardingCompleted ? auth.publicProfileHref : null);
  const returnHref = navigation.href;
  const selfHref = eventDetailHref(courseEventId, returnHref);
  let item: AcademyDetail | null;
  try { item = await readEventDetail(courseEventId); }
  catch {
    return <><main className="torch-event-detail mx-auto max-w-[1160px] px-torch-16 pb-24 pt-torch-24 torch-wide:pt-[28px]"><section className="rounded-2xl border border-weldoo-border-light bg-white p-torch-24"><h1 className="text-lg font-bold text-weldoo-ink">Could not load this event</h1><p className="mt-torch-8 text-sm text-weldoo-slate">Please try again in a moment.</p><div className="mt-torch-12 flex flex-wrap gap-torch-16"><a className="inline-flex min-h-11 items-center font-semibold text-weldoo-indigo" href={selfHref}>Try again</a><Link className="inline-flex min-h-11 items-center text-weldoo-slate" href={returnHref}>{navigation.label}</Link></div></section></main></>;
  }
  if (!item) notFound();
  const ended = hasEventEnded(item);
  const eligible = Boolean(auth && auth.status === "active" && auth.onboardingCompleted && ["professional","company","training_provider"].includes(auth.profileType ?? ""));
  const states = eligible && auth ? await readEventActionState(await createSupabaseServerClient(),item.id,auth.profileId) : {saved:false,interested:false};
  const virtual = isVirtualEvent(item), location = getEventLocation(item);
  const zone=await requestZone();
  const eventDate=getEventDatePresentation(item.starts_at,item.ends_at,zone).label;
  const schedule=courseSchedule(item.starts_at,item.ends_at,zone);
  const dateRange=schedule.time?eventDate+' · '+schedule.time:eventDate;
  const price = item.price_text?.trim() || "Price TBC";
  const agenda = item.agenda?.split(/\r?\n/).map(line=>line.trim()).filter(Boolean) ?? [];
  const tags = getTags(item);
  const theme = getArtworkTheme(item);
  const mapLocation = { address: item.event_address, city: item.event_city, country: item.event_country };
  const addressLine = !virtual && item.event_address ? eventAddressLine(mapLocation) : "";
  const mapHref = !virtual && eventLocationEnabled() ? eventMapHref(mapLocation) : null;
  const signInHref = `/auth/sign-in?redirectTo=${encodeURIComponent(selfHref)}`;

  return (
    <>
      <main className="torch-event-detail mx-auto max-w-[1160px] px-torch-16 pb-24 pt-torch-24 torch-wide:pt-[28px]">
        <Link data-sheet-back className="mb-torch-20 inline-flex min-h-11 torch-wide:min-h-0 items-center gap-torch-6 text-[14.3px] font-medium text-weldoo-muted hover:text-weldoo-indigo" href={returnHref}>
          <svg aria-hidden="true" className="h-[18px] w-[18px] shrink-0" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24"><path d="m15 18-6-6 6-6"/></svg> {navigation.label}
        </Link>
        <article aria-labelledby="event-title" className="rounded-torch-lg border border-weldoo-border-light bg-white shadow-weldoo-sm">
          <header className="relative isolate grid min-w-0 grid-cols-1 overflow-hidden rounded-t-torch-lg bg-[var(--torch-night)] text-white">
            {/* On small screens, keep cover artwork separate from the readable event heading. */}
            <div aria-hidden="true" className="pointer-events-none aspect-[21/7] w-full min-w-0 self-start [grid-area:1/1]"/>
            <div className="absolute inset-x-0 top-0 -z-20 aspect-[21/7] torch-desktop:inset-0 torch-desktop:aspect-auto"><PublicProfileImage className="h-full w-full object-cover" src={eventCoverHref(item.cover_path)} fallback={<EventArtwork item={item}/>}/></div>
            <div className="absolute inset-0 -z-10 bg-[linear-gradient(to_bottom,transparent_30%,rgba(10,10,30,.75)_100%)]"/>
            <div className="min-w-0 self-end bg-[var(--torch-night)] p-torch-20 [grid-area:2/1] torch-desktop:bg-transparent torch-desktop:px-torch-40 torch-desktop:py-torch-32 torch-desktop:[grid-area:1/1]">
              <span className="mb-torch-12 inline-flex min-h-[30px] items-center gap-torch-6 rounded-full border px-torch-14 py-torch-4 text-[12.1px] font-bold uppercase leading-torch-1-4 tracking-[0.04em] backdrop-blur-[8px]" style={{background:"rgba(255,255,255,.15)",borderColor:"rgba(255,255,255,.2)"}}>{virtual?<IconMonitor className="h-3.5 w-3.5 shrink-0"/>:<IconPerson className="h-3.5 w-3.5 shrink-0"/>}{virtual?"Virtual":"In person"}</span>
              <h1 id="event-title" className="mb-torch-10 text-size-title torch-desktop:text-[30.8px] font-extrabold leading-torch-1-2 tracking-[-0.5px] [overflow-wrap:anywhere]">{item.title}</h1>
              <div className="flex flex-wrap gap-torch-16"><HeroMeta icon={<IconCalendar className="mt-torch-2 h-4 w-4 shrink-0"/>}>{dateRange}</HeroMeta><HeroMeta icon={virtual?<IconMonitor className="mt-torch-2 h-4 w-4 shrink-0"/>:<IconLocation className="mt-torch-2 h-4 w-4 shrink-0"/>}>{location}</HeroMeta></div>
            </div>
          </header>
          <div className="grid min-w-0 torch-desktop:grid-cols-[minmax(0,1fr)_320px]">
            <div className="min-w-0 space-y-torch-24 border-b border-weldoo-border-light px-torch-20 py-torch-24 torch-desktop:border-b-0 torch-desktop:border-r torch-desktop:px-torch-40 torch-desktop:py-[36px]">
              <section aria-labelledby="event-about"><h2 className="mb-torch-14 text-[17.6px] font-bold tracking-[-0.2px] text-weldoo-ink" id="event-about">About this event</h2><p className="whitespace-pre-line text-[15.4px] leading-[1.75] text-weldoo-ink [overflow-wrap:anywhere]">{item.description}</p></section>
              {item.expectations?.length ? <section aria-labelledby="event-expectations"><h2 className="mb-torch-14 text-[17.6px] font-bold tracking-[-0.3px] text-weldoo-ink" id="event-expectations">What to expect</h2><ul className="space-y-torch-10">{item.expectations.map((point, index) => <li className="flex min-w-0 items-start gap-torch-12 text-[14.3px] leading-torch-1-6 text-weldoo-ink" key={index}><span aria-hidden="true" className="mt-torch-2 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-weldoo-indigo/10 text-weldoo-indigo"><svg className="h-[11px] w-[11px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12 4 4L19 6"/></svg></span><span className="min-w-0 [overflow-wrap:anywhere]">{point}</span></li>)}</ul></section> : null}
              <EventAgendaSection days={localAgenda(item.agenda_days??[],item.starts_at,zone)} zone={zone} legacyAgenda={agenda}/>
              <EventSpeakersSection speakers={item.speakers}/>

            </div>
            <aside aria-label="Event details and actions" className="min-w-0 space-y-torch-20 px-torch-20 py-torch-24 torch-desktop:px-[28px] torch-desktop:py-torch-32">
              <div className="flex flex-wrap items-baseline justify-between gap-torch-8 rounded-torch-md bg-weldoo-bg px-torch-20 py-torch-16"><div className="min-w-0"><p className="text-[12.1px] text-weldoo-muted">Price</p><p className="text-[28.6px] leading-torch-1-2 font-extrabold tracking-[-0.5px] text-weldoo-ink [overflow-wrap:anywhere]">{price}</p></div>{price.toLowerCase()==="free"?<span className="rounded-full bg-emerald-500/10 px-torch-10 py-torch-4 text-xs font-bold text-emerald-700">Free</span>:null}</div>
              {ended ? <p role="status" className="text-size-meta text-weldoo-muted">This event has ended.</p> : null}
              <div className="torch-event-cta">
                <FreemiumAlternative free={<button className="inline-flex min-h-12 w-full items-center justify-center gap-torch-8 rounded-torch-md bg-torch-gradient-indigo shadow-torch-cta px-torch-16 text-[15.4px] font-bold text-white disabled:opacity-60" disabled={ended} data-premium="event" type="button"><IconExternal className="h-[17px] w-[17px] shrink-0"/>{virtual ? "Join event" : "Register now"}</button>}><button className="inline-flex min-h-12 w-full items-center justify-center gap-torch-8 rounded-torch-md bg-torch-gradient-indigo shadow-torch-cta px-torch-16 text-[15.4px] font-bold text-white disabled:opacity-60" disabled title="Event registration is not available yet." type="button"><IconExternal className="h-[17px] w-[17px] shrink-0"/>{virtual ? "Join event" : "Register now"}</button></FreemiumAlternative>
                {ended ? <CourseSaveButton compactMobile courseEventId={item.id} initialSaved={Boolean(states.saved)} itemLabel="event" signedIn={false}/> : eligible&&auth ? states.saved===null ? <div role="status"><p className="text-sm text-weldoo-slate">Could not load your saved status.</p><a className="inline-flex min-h-11 items-center text-sm font-semibold text-weldoo-indigo" href={selfHref}>Reload actions</a></div> : <CourseSaveButton compactMobile courseEventId={item.id} initialSaved={states.saved} itemLabel="event" key={`save:${item.id}:${auth.profileId}`} signedIn viewerId={auth.profileId}/> : !auth ? <Link className="inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-weldoo-indigo px-torch-16 text-sm font-semibold text-weldoo-indigo" href={signInHref}>Save event</Link> : !auth.onboardingCompleted ? <Link className="inline-flex min-h-11 items-center text-sm font-semibold text-weldoo-indigo" href="/onboarding">Complete your profile to save</Link> : <button className="min-h-11 w-full rounded-xl border border-weldoo-indigo text-weldoo-indigo disabled:opacity-60" disabled type="button">Save event</button>}
                <EventShareButton disabled={ended} compactMobile canSend={eligible} eventId={item.id} event={sharedEventPreview(item,zone)} canShare={eligible && eventFeedSharingEnabled()} viewer={eligible && auth ? {id:auth.profileId,name:auth.displayName ?? "",avatar:auth.avatarUrl ?? null} : undefined}/>

              </div>
              <dl className="space-y-torch-16 border-t border-weldoo-border-light pt-torch-20"><InfoRow icon={<IconCalendar/>} label="Date" value={dateRange}/><InfoRow icon={virtual?<IconMonitor/>:<IconLocation/>} label="Location" value={<><span>{location}</span>{addressLine ? <span className="mt-torch-4 block text-weldoo-muted">{addressLine}</span> : null}{mapHref ? <a className="mt-torch-4 inline-flex min-h-11 items-center text-size-meta font-semibold text-weldoo-indigo" href={mapHref} rel="noopener noreferrer" target="_blank">View on Google Maps</a> : null}</>}/><InfoRow icon={virtual?<IconMonitor/>:<IconPerson/>} label="Format" value={virtual?"Virtual":"In person"}/></dl>

              {tags.length?<section className="border-t border-weldoo-border-light pt-torch-20"><h2 className="mb-torch-10 text-size-body-long font-bold tracking-[-0.2px] text-weldoo-ink">Topics</h2><div className="flex flex-wrap gap-torch-8">{tags.map((tag,index)=><span className="inline-flex min-h-[30px] min-w-0 max-w-full items-center rounded-full border border-weldoo-indigo/15 bg-weldoo-indigo/[0.07] px-torch-14 py-torch-4 text-size-meta font-semibold text-weldoo-indigo [overflow-wrap:anywhere]" key={index}>{tag}</span>)}</div></section>:null}
            </aside>
          </div>
        </article>
      </main>
    </>
  );
}
