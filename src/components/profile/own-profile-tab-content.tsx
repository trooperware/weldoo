import {JobMatchIndicator} from "@/components/jobs/job-match";
import {readJobMatches,type JobMatch} from "@/lib/jobs/matching";
import {CourseOwnerActions} from '@/components/academy/course-owner-actions';
import {academyCatalogEnabled} from '@/lib/academy/catalog';
import {CourseEditButton} from '@/components/academy/course-edit-button';
import {JobApplicantsButton} from "@/components/jobs/job-applicants-button";
import {JobOwnerActions} from "@/components/jobs/job-owner-actions";
import {EventOwnerActions} from "@/components/events/event-owner-actions";
import { EventEditButton } from "@/components/events/event-edit-button";
import { academyDetailHref } from "@/lib/academy/navigation";
import Link from "next/link";
import { EventActivityAction } from "@/components/events/event-activity-action";
import { eventDetailHref } from "@/lib/events/filters";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { PeopleConnectionCard } from "@/components/profile/people-connection-card";
import { PublicProfileSectionCard } from "@/components/profile/public-profile-layout";
import { Badge } from "@/components/ui";
import { getOwnProfileTabData, type OwnProfileTabData, type OwnProfileType } from "@/lib/profile/own-tab-queries";
import { PROFILE_TABS, profileTabHref, type ProfileSectionKey, type ProfileTabSelection } from "@/lib/profile/tabs";

function pageHref(baseHref: string, selection: ProfileTabSelection, key: ProfileSectionKey, page: number) {
  return profileTabHref(baseHref, { ...selection, pages: { ...selection.pages, [key]: page } });
}

function Pagination({ baseHref, selection, sectionKey, page, hasMore, label }: {
  baseHref: string; selection: ProfileTabSelection; sectionKey: ProfileSectionKey; page: number; hasMore: boolean; label: string;
}) {
  if (page === 1 && !hasMore) return null;
  return <nav aria-label={`${label} pages`} className="mt-torch-20 flex flex-wrap items-center justify-between gap-torch-12 text-sm">
    {page > 1 ? <Link className="inline-flex min-h-11 items-center rounded-full border border-weldoo-border-light px-torch-16 py-torch-8 font-semibold text-weldoo-indigo hover:bg-weldoo-indigo/5" href={pageHref(baseHref, selection, sectionKey, page - 1)} scroll={false} prefetch={false}>Previous</Link> : <span />}
    <span className="text-xs text-weldoo-muted">Page {page}</span>
    {hasMore ? <Link className="inline-flex min-h-11 items-center rounded-full border border-weldoo-border-light px-torch-16 py-torch-8 font-semibold text-weldoo-indigo hover:bg-weldoo-indigo/5" href={pageHref(baseHref, selection, sectionKey, page + 1)} scroll={false} prefetch={false}>Next</Link> : <span />}
  </nav>;
}

function formatDate(value?: string | null) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : new Intl.DateTimeFormat("en", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(date);
}

function EventIcon({ type, className = "h-[13px] w-[13px]" }: { type: "calendar" | "location" | "edit"; className?: string }) {
  return <svg aria-hidden="true" className={`${className} shrink-0`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    {type === "calendar" ? <><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M3 10h18M8 2v4m8-4v4"/></> : type === "location" ? <><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0Z"/><circle cx="12" cy="10" r="3"/></> : <><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7M18 2l4 4-12 12-5 1 1-5Z"/></>}
  </svg>;
}

function EventStatus({ status, className = "" }: { status: string; className?: string }) {
  return <span className={`w-fit rounded-full px-torch-14 py-torch-4 text-xs font-semibold ${status === "Published" ? "bg-[var(--torch-success-bg)] text-torch-success-ink" : "bg-[var(--torch-bg2)] text-weldoo-indigo"} ${className}`}>{status}</span>;
}

export function OwnProfileTabView({ data, baseHref, selection, ownerId, matches }: {
  matches?:Map<string,JobMatch>; ownerId?: string; data: OwnProfileTabData; baseHref: string; selection: ProfileTabSelection;
}) {
  const isEvents = selection.tab === "events";
  const returnHref = profileTabHref(baseHref, selection);
  const manageHref = (href:string) => isEvents || selection.tab === "jobs" || selection.tab === "courses" ? `${href}${href.includes("?")?"&":"?"}returnTo=${encodeURIComponent(returnHref)}` : href;
  const title = PROFILE_TABS.find((tab) => tab.value === selection.tab)?.label ?? "About";
  const browseHref = selection.tab === "jobs" ? "/jobs" : selection.tab === "events" ? "/events" : "/academy";
  if (selection.tab === "people") return <section aria-label="Your connections">
    <h2 className="sr-only">People</h2>
    {data.people?.length ? <div className="mt-torch-8 grid grid-cols-2 gap-torch-8 torch-wide:gap-torch-16 torch-desktop:grid-cols-4">
      {data.people.map((person) => <PeopleConnectionCard key={person.id} person={person} />)}
    </div> : <PublicProfileSectionCard title="Your connections">
      <p className="text-sm leading-torch-1-4 text-weldoo-muted">{(data.peoplePage ?? 1) > 1 ? "No visible connections on this page. Try the previous page." : "No accepted connections to show yet. Find members in Network to connect."}</p>
      <Link className="mt-torch-12 inline-flex min-h-11 items-center text-sm font-semibold text-weldoo-indigo hover:underline" href="/network">Browse Network</Link>
    </PublicProfileSectionCard>}
    <Pagination baseHref={baseHref} selection={selection} sectionKey="people" page={data.peoplePage ?? 1} hasMore={data.peopleHasMore ?? false} label="Connections" />
  </section>;
  if (selection.tab === "jobs") {
    const create = data.management?.find(item => item.label === "Post a job");
    const modes: Record<string,string> = {on_site:"On-site",hybrid:"Hybrid",remote:"Remote"};
    const contracts: Record<string,string> = {full_time:"Full-time",part_time:"Part-time",contract:"Contract",freelance:"Freelance",temporary:"Temporary",internship:"Internship"};
    return <>
      <h2 className="text-lg font-bold text-weldoo-ink">My Jobs</h2>
      {data.ownerType === "training_provider" && !data.sections.some(section=>section.key==="createdJobs") ? <section aria-label="Posted jobs" className="rounded-xl border border-weldoo-border-light bg-white p-torch-20"><h3 className="text-sm font-bold">Posted</h3><p className="mt-torch-12 text-size-meta text-weldoo-muted">Job posting for School accounts is not available yet.</p></section> : null}
      {[...data.sections].sort((a,b)=>["createdJobs","savedJobs","applied"].indexOf(a.key)-["createdJobs","savedJobs","applied"].indexOf(b.key)).map(section => <section aria-label={`${section.title} jobs`} id={`profile-jobs-${section.key}`} tabIndex={-1} key={section.key} className="min-w-0 rounded-xl border border-weldoo-border-light bg-white px-torch-16 py-torch-20 outline-none torch-wide:px-torch-24">
        <div className="mb-torch-10 flex flex-wrap items-center justify-between gap-torch-8">
          <h3 className="text-sm font-bold text-weldoo-ink">{section.title}{section.total != null ? ` (${section.total.toLocaleString("en")})` : ""}</h3>
          {section.key === "createdJobs" && create ? <Link className="inline-flex min-h-11 items-center justify-center rounded-full bg-weldoo-indigo px-torch-12 text-xs font-semibold text-white" href={manageHref(create.href)} prefetch={false}>+ Post a job</Link> : null}
        </div>
        {section.items.length ? <ul>{section.items.map(item => {
          const href = item.href ? manageHref(item.href) : null;
          return <li key={item.id} className="flex min-w-0 items-center gap-torch-8 border-b border-[var(--torch-bg2)] py-torch-16 last:border-b-0 torch-wide:gap-torch-14">
            <div className="relative flex min-h-12 min-w-0 flex-1 items-center gap-torch-14">
              {item.logoUrl ? /* eslint-disable-next-line @next/next/no-img-element -- Public company logo. */
                <img src={item.logoUrl} alt="" className="h-12 w-12 shrink-0 rounded-torch-input object-contain"/> : <span aria-hidden="true" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-torch-input bg-weldoo-indigo text-white"><svg className="h-[22px] w-[22px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/></svg></span>}
              <div className="min-w-0 flex-1">
                <h4 className="text-sm font-bold leading-torch-1-4 [overflow-wrap:anywhere]">{href ? <Link href={href} prefetch={false} className="after:absolute after:inset-0 after:rounded-lg hover:text-weldoo-indigo focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-weldoo-indigo">{item.title}</Link> : item.title}</h4>
                <p className="mt-torch-2 text-size-meta leading-torch-1-4 text-weldoo-muted [overflow-wrap:anywhere]">{[item.subtitle,item.location].filter(Boolean).join(" · ")}</p>
                {item.workMode || item.contractType ? <p className="mt-torch-4 text-xs text-weldoo-muted">{[modes[item.workMode??""],contracts[item.contractType??""]].filter(Boolean).join(" · ")}</p> : null}
                {item.jobId&&<JobMatchIndicator match={matches?.get(item.jobId)}/>}
                {section.key==="createdJobs"&&item.jobId&&ownerId&&item.applicantCount!==undefined?<JobApplicantsButton jobId={item.jobId} title={item.title} viewerId={ownerId} count={item.applicantCount}/>:null}
                {section.key === "createdJobs" ? <EventStatus status={item.status} className="mt-torch-8 block torch-wide:hidden"/> : null}
              </div>
            </div>
            {section.key === "createdJobs" ? <div className="flex shrink-0 items-center gap-torch-4"><EventStatus status={item.status} className="hidden torch-wide:block"/>{item.managementHref ? <Link aria-label={`Edit job: ${item.title}`} title="Edit" href={manageHref(item.managementHref)} prefetch={false} className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-weldoo-muted hover:bg-weldoo-indigo/5"><EventIcon type="edit" className="h-3.5 w-3.5"/></Link> : null}{ownerId&&item.jobActionsAvailable&&item.jobId?<JobOwnerActions jobId={item.jobId} title={item.title} status={item.jobStatus} hidden={item.hidden} viewerId={ownerId}/>:null}</div> : ownerId&&section.key==="savedJobs"&&item.jobId?<JobOwnerActions jobId={item.jobId} title={item.title} saved viewerId={ownerId}/>:null}
          </li>;
        })}</ul> : section.page > 1 ? <p className="py-torch-16 text-center text-size-meta text-weldoo-muted">No items on this page. Try the previous page.</p> : section.key === "applied" ? <div className="py-torch-20 text-center"><p className="font-semibold">No applications yet</p><p className="mt-torch-4 text-size-meta text-weldoo-muted">When you apply to a job, it will show up here.</p><Link href="/jobs" className="mt-torch-16 inline-flex min-h-11 items-center rounded-full bg-weldoo-indigo px-torch-20 text-sm font-semibold text-white">Browse jobs</Link></div> : section.key === "createdJobs" ? <div className="py-torch-20 text-center"><p className="font-semibold">No jobs posted yet</p><p className="mt-torch-4 text-size-meta text-weldoo-muted">Post your first job offer to find the right talent.</p></div> : <p className="py-torch-16 text-center text-size-meta text-weldoo-muted">No saved jobs.</p>}
        <Pagination baseHref={baseHref} selection={selection} sectionKey={section.key} page={section.page} hasMore={section.hasMore} label={section.title}/>
      </section>)}
    </>;
  }
  if (selection.tab === "courses") {
    // Only the current tab's pages belong in a course return context.
    const courseReturn = profileTabHref(baseHref, {tab:"courses",pages:{created:selection.pages.created,saved:selection.pages.saved,interested:selection.pages.interested,enrolled:selection.pages.enrolled}});
    const managementHref = (href:string) => `${href}${href.includes("?")?"&":"?"}returnTo=${encodeURIComponent(courseReturn)}`;
    const create = data.management?.find(item=>item.label==="Create course");
    const typeLabels:Record<string,string>={online_course:"Online training",webinar:"Webinar",in_person_course:"In person",workshop:"Workshop"};
    const gradients:Record<string,string>={online_course:"from-[var(--torch-indigo)] to-[var(--torch-indigo-bright)]",webinar:"from-[var(--torch-ink)] to-[var(--torch-night)]",in_person_course:"from-[var(--torch-danger)] to-[var(--torch-danger)]",workshop:"from-[var(--torch-night)] to-[var(--torch-muted)]"};
    return <>
      <div className="flex flex-wrap items-center justify-between gap-torch-8"><h2 className="text-lg font-bold text-weldoo-ink">My Courses</h2><Link className="inline-flex min-h-11 items-center text-xs font-semibold text-weldoo-indigo hover:underline" href="/academy">Browse Academy</Link></div>
      {[...data.sections].sort((a,b)=>["created","saved","enrolled","interested"].indexOf(a.key)-["created","saved","enrolled","interested"].indexOf(b.key)).map(section=>{
        const label=section.key==="created"?"Created":section.title;
        const focusId=`profile-courses-${section.key}`;
        return <section aria-label={`${label} courses`} className="min-w-0 rounded-xl border border-weldoo-border-light bg-white px-torch-16 py-torch-20 outline-none torch-wide:px-torch-24" id={focusId} key={section.key} tabIndex={-1}>
          <div className="mb-torch-10 flex flex-wrap items-center justify-between gap-torch-8"><h3 className="text-sm font-bold text-weldoo-ink">{label}{section.total!=null?` (${section.total.toLocaleString("en")})`:""}</h3>{section.key==="created"&&create?<Link className="inline-flex min-h-11 items-center justify-center rounded-full bg-weldoo-indigo px-torch-12 text-xs font-semibold text-white" href={managementHref(create.href)} prefetch={false}>+ Create course</Link>:null}</div>
          {section.key==="interested"?<p className="text-xs leading-torch-1-4 text-weldoo-muted">Interest in Weldoo does not confirm enrolment or track course progress.</p>:null}
          {section.items.length?<ul>{section.items.map(item=>{
            const href=item.courseId&&item.href?.startsWith("/academy/")?academyDetailHref(item.courseId,courseReturn,baseHref):item.href?.startsWith("/training-provider/academy")?managementHref(item.href):item.href;
            return <li className="flex min-w-0 items-center gap-torch-8 border-b border-[var(--torch-bg2)] py-torch-16 last:border-b-0 torch-wide:gap-torch-14" key={item.id}>
              <div className="relative flex min-h-12 min-w-0 flex-1 items-center gap-torch-14">
                {item.coverHref?/* eslint-disable-next-line @next/next/no-img-element -- Authenticated course cover endpoint. */
                <img src={item.coverHref} alt="" className="h-12 w-12 shrink-0 rounded-lg object-cover"/>:<span aria-hidden="true" className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br ${gradients[item.courseType??""]??gradients.online_course} text-xs font-bold text-white`}>{item.title.slice(0,3).toUpperCase()}</span>}
                <div className="min-w-0 flex-1"><h4 className="text-sm font-bold leading-torch-1-4 text-weldoo-ink [overflow-wrap:anywhere]">{href?<Link className="after:absolute after:inset-0 after:rounded-lg hover:text-weldoo-indigo focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-weldoo-indigo" href={href} prefetch={false}>{item.title}</Link>:item.title}{item.hidden?<span className="ml-torch-4 text-xs font-normal text-weldoo-muted">(hidden)</span>:null}</h4>
                  <p className="mt-torch-2 text-size-meta leading-torch-1-4 text-weldoo-muted [overflow-wrap:anywhere]">{[typeLabels[item.courseType??""]??"Course",item.duration].filter(Boolean).join(" · ")}</p>
                  {item.subtitle?<p className="mt-torch-4 text-xs text-weldoo-muted [overflow-wrap:anywhere]">{item.subtitle}</p>:null}
                  {section.key==="created"||section.key==="enrolled"?<EventStatus status={item.status} className="mt-torch-8 block torch-wide:hidden"/>:item.status.includes(" · ")?<p className="mt-torch-4 text-xs text-weldoo-muted">{item.status.split(" · ").slice(1).join(" · ")}</p>:null}
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-torch-4">{section.key==="created"||section.key==="enrolled"?<EventStatus status={item.status} className="hidden torch-wide:block"/>:null}
                {academyCatalogEnabled()&&ownerId&&item.courseId&&section.key==="created"?<CourseEditButton courseId={item.courseId} title={item.title} viewerId={ownerId} returnHref={courseReturn}/>:item.managementHref?<Link aria-label={`Manage course: ${item.title}`} title="Manage course" className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-weldoo-muted hover:bg-weldoo-indigo/5 hover:text-weldoo-indigo focus-visible:outline-2 focus-visible:outline-weldoo-indigo" href={managementHref(item.managementHref)} prefetch={false}><EventIcon type="edit" className="h-3.5 w-3.5"/></Link>:null}
                {academyCatalogEnabled()&&ownerId&&item.courseId&&section.key==="created"?<CourseOwnerActions courseId={item.courseId} title={item.title} viewerId={ownerId} hidden={item.hidden}/>:null}{ownerId&&item.courseId&&(section.key==="saved"||section.key==="interested")?<EventActivityAction eventId={item.courseId} itemLabel="course" viewerId={ownerId} kind={section.key} title={item.title} focusId={focusId}/>:null}
              </div>
            </li>;
          })}</ul>:<p className="py-torch-16 text-center text-size-meta text-weldoo-muted">{section.page>1?"No items on this page.":section.key==="created"?"You haven’t created any courses yet.":section.key==="saved"?"No saved courses.":section.key==="enrolled"?"No enrolled courses.":"No interests recorded yet."}</p>}
          {section.page>1&&!section.items.length?<Link className="inline-flex min-h-11 items-center text-sm font-semibold text-weldoo-indigo" href={pageHref(baseHref,selection,section.key,1)} scroll={false}>Back to first page</Link>:null}
          <Pagination baseHref={baseHref} selection={selection} sectionKey={section.key} page={section.page} hasMore={section.hasMore} label={`${label} courses`}/>
          {section.key==="created"?<nav aria-label="Course management" className="mt-torch-12 flex flex-wrap gap-x-torch-20 border-t border-weldoo-border-light pt-torch-8">{data.management?.filter(item=>item!==create).map(item=><Link className="inline-flex min-h-11 items-center text-xs font-semibold text-weldoo-indigo hover:underline" href={managementHref(item.href)} key={item.href} prefetch={false}>{item.label}</Link>)}</nav>:null}
        </section>;
      })}
    </>;
  }
  if (isEvents) {
    const order = ["created", "saved", "interested"];
    const sections = [...data.sections].filter(section=>section.key!=="interested").sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key));
    const create = data.management?.find((item) => item.label === "Create event");
    return <>
      <h2 className="text-lg font-bold text-weldoo-ink">My Events</h2>
      {data.ownerType==="company"?<section className="rounded-xl border border-weldoo-border-light bg-white p-torch-20"><div className="flex items-center justify-between"><h3 className="text-sm font-bold">Created</h3><button disabled type="button" className="min-h-11 rounded-full bg-weldoo-indigo px-torch-12 text-xs font-semibold text-white opacity-50">+ Create event</button></div><p className="text-sm text-weldoo-muted">Event creation for Company accounts is not available yet.</p></section>:null}
      {sections.map((section) => {
        const label = section.key === "created" ? "Created" : section.title;
        const focusId = `profile-events-${section.key}`;
        return <section className="min-w-0 rounded-xl border border-weldoo-border-light bg-white px-torch-16 py-torch-20 outline-none torch-wide:px-torch-24" id={focusId} key={section.key} tabIndex={-1} aria-label={`${label} events`}>
          <div className="mb-torch-10 flex flex-wrap items-center justify-between gap-torch-8">
            <h3 className="text-sm font-bold text-weldoo-ink">{label}{section.total != null ? ` (${section.total.toLocaleString("en")})` : ""}</h3>
            {section.key === "created" && create ? <Link className="inline-flex min-h-11 items-center justify-center rounded-full bg-weldoo-indigo px-torch-12 text-xs font-semibold text-white hover:brightness-110" href={manageHref(create.href)} prefetch={false}>+ Create event</Link> : null}
          </div>
          {section.key === "interested" ? <p className="text-xs leading-torch-1-4 text-weldoo-muted">Interest in Weldoo does not confirm registration or enrolment.</p> : null}
          {section.items.length ? <ul>
            {section.items.map((item) => {
              const href = item.eventId && item.href?.startsWith("/events/") ? eventDetailHref(item.eventId, returnHref) : item.href?.startsWith("/training-provider/academy") ? manageHref(item.href) : item.href;
              const content = <>
                {item.coverHref?/* eslint-disable-next-line @next/next/no-img-element -- Authenticated event cover endpoint. */
                <img alt="" src={item.coverHref} className="h-12 w-12 shrink-0 rounded-lg object-cover"/>:<span aria-hidden="true" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-weldoo-indigo text-white"><EventIcon type="calendar" className="h-[22px] w-[22px]"/></span>}
                <div className="min-w-0 flex-1">
                  <h4 className="text-sm font-bold leading-torch-1-4 text-weldoo-ink [overflow-wrap:anywhere]">{section.key==="created"&&(item.hidden||item.status!=="Published")&&item.eventId&&ownerId?<EventEditButton eventId={item.eventId} title={item.title} viewerId={ownerId} returnHref={returnHref} triggerLabel={item.title+(item.hidden?" (hidden)":"")}/>:href ? <Link className="after:absolute after:inset-0 after:rounded-lg hover:text-weldoo-indigo focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-4 focus-visible:after:outline-weldoo-indigo" href={href} prefetch={false}>{item.title}{item.hidden?<span className="text-xs font-normal text-weldoo-muted"> (hidden)</span>:null}</Link> : item.title}</h4>
                  <p className="mt-torch-2 flex items-start gap-torch-4 text-size-meta leading-torch-1-4 text-weldoo-muted"><EventIcon type="calendar" className="mt-torch-2 h-[13px] w-[13px]"/><span className="min-w-0 [overflow-wrap:anywhere]">{item.dateLabel ?? formatDate(item.date) ?? "Date TBC"}</span></p>
                  <p className="mt-torch-4 flex items-start gap-torch-4 text-xs leading-torch-1-4 text-weldoo-muted"><EventIcon type="location" className="mt-torch-2 h-[13px] w-[13px]"/><span className="min-w-0 [overflow-wrap:anywhere]">{item.location || "Location TBC"}</span></p>
                  {section.key === "created" ? <EventStatus status={item.status} className="mt-torch-8 block torch-wide:hidden"/> : null}
                  {section.key !== "created" && item.status.includes(" · ") ? <p className="mt-torch-4 text-xs text-weldoo-muted">{item.status.split(" · ").slice(1).join(" · ")}</p> : null}
                </div>
              </>;
              return <li className="flex min-w-0 items-center gap-torch-8 border-b border-[var(--torch-bg2)] py-torch-16 last:border-b-0 torch-wide:gap-torch-14" key={item.id}>
                <div className="relative flex min-h-12 min-w-0 flex-1 items-center gap-torch-14">{content}</div>
                <div className="flex shrink-0 items-center gap-torch-4">
                  {section.key === "created" ? <EventStatus status={item.status} className="hidden torch-wide:block"/> : null}
                  {item.managementHref && item.eventId && ownerId ? <EventEditButton eventId={item.eventId} title={item.title} viewerId={ownerId} returnHref={returnHref}/> : null}
                  {ownerId&&item.eventId&&item.managementHref?<EventOwnerActions eventId={item.eventId} viewerId={ownerId} title={item.title} hidden={item.hidden} visibilityAvailable={item.visibilityAvailable}/>:null}
                  {ownerId && item.eventId && (section.key === "saved" || section.key === "interested") ? <EventActivityAction eventId={item.eventId} viewerId={ownerId} kind={section.key} title={item.title} focusId={focusId}/> : null}
                </div>
              </li>;
            })}
          </ul> : <p className="py-torch-16 text-center text-size-meta text-weldoo-muted">{section.page > 1 ? "No items on this page. Try the previous page." : section.key === "saved" ? "No saved events." : section.key === "interested" ? "No interests recorded yet." : "You haven’t created any events yet."}</p>}
          <Pagination baseHref={baseHref} selection={selection} sectionKey={section.key} page={section.page} hasMore={section.hasMore} label={label}/>

        </section>;
      })}
      <section aria-label="Attending events" className="rounded-xl border border-weldoo-border-light bg-white p-torch-20"><h3 className="text-sm font-bold text-weldoo-ink">Attending</h3><p className="mt-torch-12 text-size-meta text-weldoo-muted">Event registration is not available yet.</p></section>
    </>;
  }
  return <>
    <div className="flex flex-wrap items-center justify-between gap-torch-12 px-torch-4">
      <h2 className="text-xl font-bold text-weldoo-ink">{title}</h2>
      <Link className="inline-flex min-h-11 items-center rounded-full border border-weldoo-border-light bg-white px-torch-16 py-torch-8 text-xs font-semibold text-weldoo-indigo hover:bg-weldoo-indigo/5" href={browseHref}>Browse {title.toLowerCase()}</Link>
    </div>
    {data.management?.length ? <div className="flex flex-wrap gap-torch-8">
      {data.management.map((item) => <Link className="inline-flex min-h-11 items-center rounded-full bg-weldoo-indigo px-torch-16 py-torch-8 text-xs font-semibold text-white hover:brightness-110" href={item.href === "/company/jobs" ? manageHref(item.href) : item.href} key={item.href}>{item.label}</Link>)}
    </div> : null}
    {data.sections.map((section) => <div className="min-w-0 outline-none" id={`profile-${selection.tab}-${section.key}`} key={section.key} tabIndex={-1} aria-label={section.title}>
      <PublicProfileSectionCard title={section.title}>
      <p className="mb-torch-16 text-sm leading-torch-1-4 text-weldoo-muted">{section.description}</p>
      {section.items.length ? <ul className="space-y-torch-12">
        {section.items.map((item) => {
          const href = item.href?.startsWith("/company/jobs") ? manageHref(item.href) : selection.tab === "jobs" && item.href?.startsWith("/jobs/") ? `${item.href}?returnTo=${encodeURIComponent(returnHref)}` : item.href;
          return <li key={item.id} className="flex min-w-0 gap-torch-12 rounded-xl border border-weldoo-border-light p-torch-16">
          <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-torch-8">
            <h3 className="min-w-0 flex-1 font-bold text-weldoo-ink [overflow-wrap:anywhere]">{href ? <Link className="inline-flex min-h-11 items-center hover:text-weldoo-indigo hover:underline" href={href}>{item.title}</Link> : item.title}</h3>
            <Badge className="h-auto min-h-7 max-w-full py-torch-4 [overflow-wrap:anywhere]" variant="default">{item.status}</Badge>
          </div>
          {selection.tab === "jobs" && item.managementHref ? <Link className="inline-flex min-h-11 items-center text-xs font-semibold text-weldoo-indigo hover:underline" href={manageHref(item.managementHref)}>Manage job<span className="sr-only">: {item.title}</span></Link> : null}
          {item.subtitle ? <p className="mt-torch-4 text-sm text-weldoo-slate [overflow-wrap:anywhere]">{item.subtitle}</p> : null}
          {item.location || item.dateLabel || formatDate(item.date) ? <p className="mt-torch-8 text-xs leading-torch-1-4 text-weldoo-muted [overflow-wrap:anywhere]">{[item.location, item.dateLabel ?? formatDate(item.date)].filter(Boolean).join(" · ")}</p> : null}
          </div>
        </li>;})}
      </ul> : <p className="text-sm leading-torch-1-4 text-weldoo-muted">{section.page > 1 ? "No items on this page. Try the previous page." : section.key === "interested" ? "No interests recorded yet." : section.key === "saved" ? "No saved items yet." : `No ${section.title.toLowerCase()} yet.`}</p>}
      <Pagination baseHref={baseHref} selection={selection} sectionKey={section.key} page={section.page} hasMore={section.hasMore} label={section.title} />
      </PublicProfileSectionCard>
    </div>)}
  </>;
}

export async function OwnProfileTabContent({ supabase, ownerId, profileType, baseHref, selection }: {
  supabase: SupabaseClient<Database>; ownerId: string; profileType: OwnProfileType; baseHref: string; selection: ProfileTabSelection;
}) {
  let data: OwnProfileTabData | null;
  let matches: Map<string,JobMatch> | undefined;
  try {
    data = await getOwnProfileTabData(supabase, ownerId, profileType, selection);
    if(data && profileType==="professional" && selection.tab==="jobs"){
      const ids=data.sections.flatMap(section=>section.items.flatMap(item=>item.href && item.jobId ? [item.jobId] : []));
      matches=await readJobMatches(supabase,{profileType,profileId:ownerId},ids);
    }
  } catch {
    return <PublicProfileSectionCard title="This section couldn’t load">
      <p role="alert" className="text-sm text-weldoo-muted">Please try again. Your profile is still available.</p>
      <a className="mt-torch-16 inline-flex rounded-full border border-weldoo-border-light px-torch-16 py-torch-8 text-sm font-semibold text-weldoo-indigo" href={profileTabHref(baseHref, selection)}>Retry</a>
    </PublicProfileSectionCard>;
  }
  if (!data) return <PublicProfileSectionCard title="Private profile section"><p className="text-sm text-weldoo-muted">This section is available to the active profile owner.</p></PublicProfileSectionCard>;
  return <OwnProfileTabView matches={matches} ownerId={ownerId} baseHref={baseHref} selection={selection} data={data} />;
}
