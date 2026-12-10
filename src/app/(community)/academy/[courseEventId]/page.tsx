import {requestZone} from '@/lib/time/request-zone';
import {currentFreemium} from "@/lib/plans/freemium";
import {PremiumLink,PremiumFeature} from "@/components/plans/freemium";
import {sanitizeCurriculum} from '@/lib/academy/lesson-content';
import {CoursePlayerV23} from '@/components/academy/course-player-v23';
import {curriculumSchema} from '@/lib/academy/curriculum';
import {webinarRoomUrl} from "@/lib/academy/webinar";
import {WebinarWaitingV23} from "@/components/academy/webinar-waiting-v23";
import {academyCatalogEnabled} from "@/lib/academy/catalog";
import {InPersonCourseV23} from "@/components/academy/in-person-course-v23";
import type {Metadata} from "next";
import type {ReactNode} from "react";
import Link from "next/link";
import {notFound,redirect} from "next/navigation";
import {CourseInterestButton} from "@/components/academy/course-interest-button";
import {CourseSaveButton} from "@/components/academy/course-save-button";
import {ShareLinkButton} from "@/components/ui/share-link-button";
import {PublicProfileImage} from "@/components/profile/public-profile-image";
import {getAppShellIdentity} from "@/lib/auth/session";
import {createSupabaseServerClient} from "@/lib/supabase/server";
import {readAcademyDetail,readAcademyActionState,courseExternalUrl,courseSchedule} from "@/lib/academy/detail";
import {academyDetailNavigation,academyDetailHref} from "@/lib/academy/navigation";
import {COURSE_ROLES,courseLanguageLabel} from "@/lib/academy/discovery";

type Props={params:Promise<{courseEventId:string}>;searchParams?:Promise<Record<string,string|string[]|undefined>>};
const typeLabels:Record<string,string>={online_course:"Online training",webinar:"Webinar",in_person_course:"In person",workshop:"Workshop"};
const levelLabels:Record<string,string>={basic:"Basic",intermediate:"Intermediate",advanced:"Advanced"};
export async function generateMetadata({params}:Props):Promise<Metadata> {
 try {const item=await readAcademyDetail((await params).courseEventId);return item?{title:`${item.title} | Weldoo Academy`,description:item.description}:{title:"Course | Weldoo Academy"};}
 catch{return {title:"Course | Weldoo Academy"};}
}
function CourseIcon({kind}:{kind:"calendar"|"clock"|"location"|"people"}) {
 const paths={calendar:<><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></>,clock:<><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></>,location:<><path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0 1 18 0Z"/><circle cx="12" cy="10" r="3"/></>,people:<><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/></>};
 return <svg aria-hidden="true" className="mt-torch-2 h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{paths[kind]}</svg>;
}
function InfoRow({label,children}:{label:string;children:ReactNode}) {
 return <div className="flex min-w-0 items-start gap-torch-12"><span className="text-weldoo-muted"><CourseIcon kind={label==="Date"?"calendar":label==="Time"||label==="Duration"?"clock":label==="Location"?"location":"people"}/></span><div className="min-w-0"><dt className="mb-torch-4 text-size-badge font-bold uppercase tracking-[0.06em] text-weldoo-muted">{label}</dt><dd className="text-size-ui font-medium leading-torch-1-4 text-weldoo-ink [overflow-wrap:anywhere]">{children}</dd></div></div>;
}
function Section({title,children}:{title:string;children:ReactNode}) {
 return <section className="min-w-0"><h2 className="mb-torch-14 text-size-section-title font-bold tracking-[-0.2px] text-weldoo-ink">{title}</h2>{children}</section>;
}
const externalClass="inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-weldoo-border px-torch-16 py-torch-8 text-center text-sm font-semibold text-weldoo-indigo hover:bg-weldoo-bg";
export default async function AcademyDetailPage({params,searchParams}:Props) {
 const {courseEventId}=await params;
 const auth=await getAppShellIdentity();
 const ownProfileHref=auth?.status==="active"&&auth.onboardingCompleted?auth.publicProfileHref:null;
 const navigation=academyDetailNavigation((await searchParams)?.returnTo,ownProfileHref);
 const returnHref=navigation.href,selfHref=academyDetailHref(courseEventId,returnHref,ownProfileHref);
 let item:Awaited<ReturnType<typeof readAcademyDetail>>;
 try {item=await readAcademyDetail(courseEventId);}catch {
  return <><main className="mx-auto max-w-[1128px] px-torch-16 pb-24 pt-torch-24"><section className="rounded-2xl border border-weldoo-border-light bg-white p-torch-24"><h1 className="text-lg font-bold text-weldoo-ink">Could not load this course</h1><p className="mt-torch-8 text-sm text-weldoo-slate">Please try again in a moment.</p><div className="mt-torch-12 flex flex-wrap gap-torch-16"><a className="inline-flex min-h-11 items-center font-semibold text-weldoo-indigo" href={selfHref}>Try again</a><Link className="inline-flex min-h-11 items-center text-weldoo-slate" href={returnHref}>{navigation.label}</Link></div></section></main></>;
 }
 if(!item)notFound();
 // Old event links continue on their canonical page, before reading private course actions.
 if(item.type==="sector_event")redirect(`/events/${item.id}`);
 const eligible=Boolean(auth&&auth.status==="active"&&auth.onboardingCompleted&&["professional","company","training_provider"].includes(auth.profileType??""));
 const free=await currentFreemium();
 if(academyCatalogEnabled()&&item.type==='online_course'){
 if(free)return <PremiumFeature action="course"/>;
 const {data,error}=await (await createSupabaseServerClient()).from('course_curricula' as never).select('chapters').eq('course_id',item.id).maybeSingle();
 const parsed=curriculumSchema.safeParse(data?(data as {chapters:unknown}).chapters:[]);
 if(error||!parsed.success)return <><main className="mx-auto max-w-[1128px] p-torch-24"><h1 className="text-lg font-bold">Could not load this course</h1><a href={selfHref} className="inline-flex min-h-11 items-center text-weldoo-indigo">Try again</a></main></>;
 const progress=eligible&&auth?await (await createSupabaseServerClient()).from('course_lesson_progress' as never).select('lesson_id').eq('course_id',item.id).eq('profile_id',auth.profileId):{data:[],error:null};
 return <><CoursePlayerV23 key={item.id} courseId={item.id} title={item.title} chapters={sanitizeCurriculum(parsed.data,process.env.NODE_ENV==='development')} navigation={navigation} viewerId={eligible?auth?.profileId:undefined} initialCompleted={progress.data?(progress.data as {lesson_id:string}[]).map(row=>row.lesson_id):[]} progressError={Boolean(progress.error)}/></>;
 }
 const states=eligible&&auth?await readAcademyActionState(await createSupabaseServerClient(),item.id,auth.profileId):{saved:false,interested:false};
 const schedule=courseSchedule(item.starts_at,item.ends_at,await requestZone()),webinar=item.type==="webinar";
 const online=item.type==="online_course"||webinar;
 const location=online?"Online":item.location?.trim()||item.provider?.location?.trim()||"Location TBC";
 const price=item.price_text?.trim()||"Price TBC";
 const content=item.agenda?.split(/\r?\n/).map(line=>line.trim()).filter(Boolean)??[];
 const roles=COURSE_ROLES.filter(role=>item.course_roles?.includes(role.value));
 const tags=[...new Set([...item.welding_processes,...item.topics])];
 const registration=courseExternalUrl(item.external_registration_url),onlineUrl=courseExternalUrl(item.online_url),recording=courseExternalUrl(item.recording_url);
 const signInHref=`/auth/sign-in?redirectTo=${encodeURIComponent(selfHref)}`;
 if(academyCatalogEnabled()&&webinar){
 const {data,error}=await (await createSupabaseServerClient()).rpc('academy_catalog_metadata' as never,{course_ids:[item.id]} as never);
 const metrics=!error&&Array.isArray(data)?data as Array<{registered_count?:number|null}>:[];
 // eslint-disable-next-line react-hooks/purity -- Request-time server snapshot is passed to the client to avoid a hydration mismatch.
 return <><WebinarWaitingV23 id={item.id} title={item.title} description={item.description} startsAt={item.starts_at} endsAt={item.ends_at} duration={item.duration_text} schedule={schedule} speakers={item.course_instructor?[{name:item.course_instructor,role:''}]:item.speakers??[]} registeredCount={metrics[0]?.registered_count??null} navigation={navigation} initialNow={Date.now()} hasRoom={Boolean(webinarRoomUrl(item.online_url,process.env.NODE_ENV==='development'))}/></>;
 }
 if(academyCatalogEnabled()&&(item.type==='in_person_course'||item.type==='workshop')){
 const client=await createSupabaseServerClient();const {data,error}=await client.rpc('academy_catalog_metadata' as never,{course_ids:[item.id]} as never);
 const metrics=!error&&Array.isArray(data)?data as Array<{registered_count?:number|null}>:[];
 return <><InPersonCourseV23 zone={await requestZone()} free={free} item={item} navigation={navigation} saved={states.saved} eligible={eligible} viewerId={auth?.profileId} signInHref={signInHref} registeredCount={metrics[0]?.registered_count??null}/></>;
 }
 const own=eligible&&auth?.profileType==="training_provider"&&auth.publicProfileHref===`/training-providers/${item.provider?.id}`;
 const gradient=webinar?"from-[var(--torch-night)] via-weldoo-indigo to-[var(--torch-sky)]":online?"from-[var(--torch-night)] to-weldoo-indigo":"from-[var(--torch-ink)] to-[var(--torch-night)]";
 return <><main className="mx-auto max-w-[1128px] px-torch-16 pb-24 pt-torch-20 torch-desktop:pt-torch-24">
  <Link className="mb-torch-20 inline-flex min-h-11 items-center gap-torch-8 text-size-body-long font-medium text-weldoo-muted hover:text-weldoo-indigo" href={returnHref}><svg aria-hidden="true" className="h-[18px] w-[18px] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6"/></svg>{navigation.label}</Link>
  <article aria-labelledby="course-title" className="min-w-0 rounded-2xl border border-weldoo-border-light bg-white shadow-weldoo-sm">
   <header className={`relative isolate grid min-w-0 overflow-hidden rounded-t-2xl bg-gradient-to-br ${gradient} text-white`}>
    {!webinar?<div aria-hidden="true" className="pointer-events-none aspect-[3/1] min-w-0 self-start [grid-area:1/1]"/>:null}
    <svg aria-hidden="true" className="absolute inset-0 -z-10 h-full w-full" viewBox="0 0 960 320" preserveAspectRatio="xMidYMid slice"><circle cx="800" cy="60" r="240" fill="white" opacity=".05"/><rect x="70" y="50" width="500" height="220" rx="16" fill="white" fillOpacity=".03" stroke="white" strokeOpacity=".08"/><path d="M100 100h300M100 125h220" stroke="white" strokeWidth="7" opacity=".08"/></svg>
    <div className={`min-w-0 self-end p-torch-20 [grid-area:1/1] ${webinar?"torch-desktop:px-[52px] torch-desktop:pt-torch-48 torch-desktop:pb-torch-40":"torch-desktop:px-torch-40 torch-desktop:py-torch-32"}`}><span className="mb-torch-12 inline-flex min-h-[30px] items-center rounded-full border border-white/25 bg-white/10 px-torch-14 py-torch-4 text-size-meta font-bold uppercase tracking-[0.04em]">{typeLabels[item.type]}</span><h1 className={`mb-torch-12 text-size-title font-extrabold leading-torch-1-2 tracking-[-0.5px] [overflow-wrap:anywhere] `} id="course-title">{item.title}</h1><div className="flex flex-wrap items-start gap-x-torch-20 gap-y-torch-8 text-sm text-white/85"><span className="inline-flex min-w-0 items-start gap-torch-6"><CourseIcon kind="calendar"/>{schedule.date}</span>{webinar?<>{schedule.time?<span className="inline-flex items-start gap-torch-6"><CourseIcon kind="clock"/>{schedule.time}</span>:null}{item.duration_text?<span className="inline-flex items-start gap-torch-6"><CourseIcon kind="clock"/>{item.duration_text}</span>:null}</>:<span className="inline-flex min-w-0 items-start gap-torch-6 [overflow-wrap:anywhere]"><CourseIcon kind="location"/>{location}</span>}{item.level&&!webinar?<span className="rounded-full bg-white/15 px-torch-10 py-torch-4 text-size-badge font-bold uppercase">{levelLabels[item.level]}</span>:null}</div></div>
   </header>
   <div className={`grid min-w-0 ${webinar?"torch-desktop:grid-cols-[minmax(0,1fr)_340px]":"torch-desktop:grid-cols-[minmax(0,1fr)_320px]"}`}>
    <div className="min-w-0 space-y-torch-24 border-weldoo-border-light px-torch-20 py-torch-24 torch-desktop:border-r torch-desktop:px-torch-40 torch-desktop:py-torch-32">
     <Section title={`About this ${webinar?"webinar":"course"}`}><p className="whitespace-pre-line text-size-body leading-torch-1-75 text-weldoo-ink [overflow-wrap:anywhere]">{item.description}</p></Section>
     <Section title="Content">{content.length?<ol className="space-y-torch-8">{content.map((line,index)=><li className="flex min-w-0 items-start gap-torch-12 rounded-torch-input bg-weldoo-bg px-torch-16 py-torch-12 text-size-ui leading-torch-1-4 text-weldoo-ink" key={index}><span aria-hidden="true" className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-weldoo-indigo text-size-badge font-bold text-white">{index+1}</span><span className="min-w-0 [overflow-wrap:anywhere]">{line}</span></li>)}</ol>:<p className="text-sm leading-torch-1-4 text-weldoo-muted">No course content listed yet.</p>}</Section>
     {roles.length?<Section title="Who is this course for?"><div className="flex flex-wrap gap-torch-8">{roles.map(role=><span className="max-w-full rounded-full border border-weldoo-indigo/15 bg-weldoo-indigo/[0.07] px-torch-12 py-torch-4 text-xs font-semibold text-weldoo-indigo [overflow-wrap:anywhere]" key={role.value}>{role.label}</span>)}</div></Section>:null}
     <Section title="Training provider">{item.provider?<><Link className="flex min-h-11 min-w-0 items-center gap-torch-12 rounded-xl bg-weldoo-bg p-torch-16 hover:text-weldoo-indigo" href={`/training-providers/${item.provider.id}`}><span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-weldoo-indigo/10 font-bold text-weldoo-indigo"><PublicProfileImage className="h-full w-full object-contain" src={item.provider.logo_url} fallback={item.provider.name.slice(0,1).toUpperCase()}/></span><span className="min-w-0 text-sm font-semibold [overflow-wrap:anywhere]">{item.provider.name}</span></Link>{item.provider.description?<p className="mt-torch-12 whitespace-pre-line text-sm leading-torch-1-4 text-weldoo-muted [overflow-wrap:anywhere]">{item.provider.description}</p>:null}</>:<p className="text-sm text-weldoo-muted">Training provider TBC</p>}{own?<Link className="mt-torch-8 inline-flex min-h-11 items-center font-semibold text-weldoo-indigo" href={`/training-provider/academy?scope=courses&item=${item.id}&returnTo=${encodeURIComponent(returnHref)}`}>Manage this course</Link>:null}</Section>
    </div>
    <aside aria-label="Course details and actions" className="min-w-0 space-y-torch-20 border-t border-weldoo-border-light px-torch-20 py-torch-24 torch-desktop:border-t-0 torch-desktop:px-torch-24 torch-desktop:py-torch-32">
     {webinar&&schedule.status?<p className="inline-flex rounded-full bg-weldoo-indigo/[0.08] px-torch-16 py-torch-8 text-size-ui font-bold text-weldoo-indigo">{schedule.status}</p>:null}
     <div className="flex flex-wrap items-baseline justify-between gap-torch-8 rounded-xl bg-weldoo-bg px-torch-20 py-torch-16"><div className="min-w-0"><p className="text-xs text-weldoo-muted">Price</p><p className="text-size-title font-extrabold tracking-[-0.5px] text-weldoo-ink [overflow-wrap:anywhere]">{price}</p></div>{price.toLowerCase()==="free"?<span className="rounded-full bg-emerald-500/10 px-torch-10 py-torch-4 text-xs font-bold text-emerald-700">Free</span>:null}</div>
     <div className="space-y-torch-8">
      {registration?<PremiumLink action="course" className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-torch-gradient-indigo px-torch-16 py-torch-8 text-center text-size-body font-bold text-white shadow-weldoo-md hover:brightness-110" href={free?undefined:registration} target="_blank" rel="noopener noreferrer">Register on provider’s site</PremiumLink>:null}
      {eligible&&auth?<>
       {states.interested===null?<p role="status" className="rounded-xl border border-weldoo-border p-torch-12 text-sm text-weldoo-slate">Could not load your interest.</p>:<CourseInterestButton allowCancel courseEventId={item.id} initialInterested={states.interested} itemLabel={webinar?"webinar":"course"} ownerLabel="training provider" signedIn viewerId={auth.profileId} key={`interest:${item.id}:${auth.profileId}`}/>}
       {states.saved===null?<p role="status" className="rounded-xl border border-weldoo-border p-torch-12 text-sm text-weldoo-slate">Could not load your saved status.</p>:<CourseSaveButton courseEventId={item.id} initialSaved={states.saved} signedIn viewerId={auth.profileId} key={`save:${item.id}:${auth.profileId}`}/>}
       {states.saved===null||states.interested===null?<a className="inline-flex min-h-11 items-center text-sm font-semibold text-weldoo-indigo" href={selfHref}>Reload actions</a>:null}
      </>:!auth?<><Link className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-weldoo-indigo px-torch-16 text-sm font-semibold text-white" href={signInHref}>Sign in to express interest</Link><Link className={externalClass} href={signInHref}>Sign in to save</Link></>:!auth.onboardingCompleted?<Link className="inline-flex min-h-11 items-center text-sm font-semibold text-weldoo-indigo" href="/onboarding">Complete your profile to save or express interest</Link>:<p className="text-sm text-weldoo-muted">Saving and expressing interest are unavailable for this account.</p>}
      <ShareLinkButton path={`/academy/${item.id}`} entity="course"/>
      {onlineUrl?<PremiumLink action="course" className={externalClass} href={free?undefined:onlineUrl} target="_blank" rel="noopener noreferrer">Open provider’s online link</PremiumLink>:null}
      {recording?<PremiumLink action="course" className={externalClass} href={free?undefined:recording} target="_blank" rel="noopener noreferrer">View recording</PremiumLink>:null}
      <p className="pt-torch-4 text-xs leading-torch-1-4 text-weldoo-muted">Interest in Weldoo does not confirm registration, reserve a place or process payment. {registration?"Registration is managed by the training provider on their site.":"Contact the training provider for registration details."}</p>
     </div>
     <dl className="space-y-torch-16 border-t border-weldoo-border-light pt-torch-20"><InfoRow label="Date">{schedule.date}</InfoRow>{schedule.time?<InfoRow label="Time">{schedule.time}</InfoRow>:null}{item.duration_text?<InfoRow label="Duration">{item.duration_text}</InfoRow>:null}<InfoRow label="Location">{location}</InfoRow><InfoRow label="Format">{typeLabels[item.type]}</InfoRow>{item.level?<InfoRow label="Level">{levelLabels[item.level]}</InfoRow>:null}{item.course_language?<InfoRow label="Language">{courseLanguageLabel(item.course_language)}</InfoRow>:null}{item.capacity!==null?<InfoRow label="Capacity">{item.capacity}</InfoRow>:null}</dl>
     {tags.length?<div className="border-t border-weldoo-border-light pt-torch-20"><h2 className="mb-torch-12 text-sm font-bold text-weldoo-ink">Topics and welding processes</h2><div className="flex flex-wrap gap-torch-8">{tags.map(tag=><span key={tag} className="max-w-full rounded-full border border-weldoo-indigo/15 bg-weldoo-indigo/[0.07] px-torch-12 py-torch-4 text-xs font-semibold text-weldoo-indigo [overflow-wrap:anywhere]">{tag}</span>)}</div></div>:null}
    </aside>
   </div>
  </article>
 </main></>;
}
