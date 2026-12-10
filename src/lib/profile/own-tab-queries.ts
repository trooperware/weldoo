import {curriculumSchema} from '@/lib/academy/curriculum';
import {academyCatalogEnabled} from '@/lib/academy/catalog';
import {jobApplicantsEnabled} from "@/lib/jobs/applicant-reviews";
import {jobVisibilityEnabled,jobVisibilityColumns} from "@/lib/jobs/visibility";
import { jobFormV23Columns, jobFormV23Enabled } from "@/lib/jobs/form-v23";
import {eventVisibilityEnabled} from "@/lib/events/visibility";
import {eventCoversEnabled,eventCoverHref} from "@/lib/events/covers";
import { getEventDatePresentation, getEventLocation } from "@/lib/events/presentation";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Tables } from "@/types/database";
import { PROFILE_TAB_PAGE_SIZE, type ProfileSectionKey, type ProfileTabSelection } from "@/lib/profile/tabs";
import { acceptedMembersPage } from "@/lib/network/accepted-members";

export type OwnProfileType = "professional" | "company" | "training_provider";
export type ProfileActivityItem = {
  id: string; title: string; jobId?: string; jobStatus?:string;applicantCount?:number; jobActionsAvailable?:boolean; logoUrl?: string | null; workMode?: string | null; contractType?: string | null; subtitle?: string | null; location?: string | null;
  hidden?:boolean; visibilityAvailable?:boolean; coverHref?:string; courseId?: string; courseType?: string; duration?: string | null; completedAt?:string | null; eventId?: string; eventStart?:string|null;eventEnd?:string|null; dateLabel?: string; managementHref?: string;
  href?: string | null; status: string; date?: string | null;
};
export type ProfilePerson = {
  id: string; connectionId: string; name: string; headline: string | null; location: string | null;
  avatarUrl: string | null; coverUrl: string | null; href: string | null; type: OwnProfileType; typeLabel: string;
};
export type ProfileActivitySection = {
  key: ProfileSectionKey; title: string; description: string; page: number; hasMore: boolean;
  total?: number | null;
  items: ProfileActivityItem[];
};
export type OwnProfileTabData = {
  ownerType?:OwnProfileType; people?: ProfilePerson[]; peoplePage?: number; peopleHasMore?: boolean;
  sections: ProfileActivitySection[];
  management?: { href: string; label: string }[];
};

type JobRow = Pick<Tables<"jobs">, "id" | "title" | "location" | "status" | "created_at" | "work_mode" | "contract_type"> & { job_applications?:{count:number}[];hidden_previous_status?:string|null;display_company_name?: string|null; companies?: { name: string; logo_url: string | null } | null; training_providers?: {name:string;logo_url:string|null}|null };
type CourseRow = Pick<Tables<"course_events">, "id" | "title" | "location" | "type" | "status" | "starts_at" | "ends_at" | "online_url" | "created_at" | "duration_text"> & { job_applications?:{count:number}[];hidden_previous_status?:string|null;cover_path?:string|null; training_providers?: { id:string; name: string; location:string|null } | null };
const courseColumns = "id, title, location, type, status, starts_at, ends_at, online_url, created_at, duration_text, training_providers(id, name, location)";
const baseJobColumns = "id, title, location, status, created_at, work_mode, contract_type, companies(name, logo_url)";
function jobColumns(){return baseJobColumns+jobVisibilityColumns()+(jobApplicantsEnabled()?", job_applications(count)":"")+(jobFormV23Enabled()?", training_providers(name, logo_url)":"");}
const labels: Record<string, string> = { submitted: "Submitted", viewed: "Viewed", contacted: "Contacted", rejected: "Rejected", draft: "Draft", published: "Published", closed: "Closed", archived: "Archived", removed: "Removed" };
const range = (page: number) => [(page - 1) * PROFILE_TAB_PAGE_SIZE, page * PROFILE_TAB_PAGE_SIZE] as const;
function section(key: ProfileSectionKey, title: string, description: string, page: number, items: ProfileActivityItem[], rowCount: number): ProfileActivitySection {
  return { key, title, description, page, items, hasMore: rowCount > PROFILE_TAB_PAGE_SIZE };
}
function eventPresentation(row: CourseRow) {
  const date = getEventDatePresentation(row.starts_at, row.ends_at).label;
  return {hidden:Boolean(row.hidden_previous_status),visibilityAvailable:eventVisibilityEnabled(),coverHref:eventCoverHref(row.cover_path),eventId:row.id,eventStart:row.starts_at,eventEnd:row.ends_at, dateLabel:date === "Date TBC" ? date : `${date} (UTC)`, location:getEventLocation({online_url:row.online_url,location:row.location,provider:row.training_providers ?? null})};
}
const courseHref = (item: CourseRow) => `/${item.type === "sector_event" ? "events" : "academy"}/${item.id}`;

async function loadPeople(supabase: SupabaseClient<Database>, ownerId: string, page: number): Promise<OwnProfileTabData> {
  const { members, hasMore } = await acceptedMembersPage(supabase, ownerId, page, PROFILE_TAB_PAGE_SIZE);
  return { sections: [], peoplePage: page, peopleHasMore: hasMore, people: members.map((person) => ({
    id: person.id, connectionId: person.connectionId, name: person.display_name, headline: person.headline, location: person.location,
    avatarUrl: person.avatar_url, coverUrl: person.cover_url, href: person.href,
    type: person.profile_type === "company" ? "company" : person.profile_type === "training_provider" ? "training_provider" : "professional",
    typeLabel: person.profile_type === "professional" ? "Professional" : person.profile_type === "company" ? "Company" : "Training provider",
  })) };
}

function jobActivity(row: JobRow | null, jobId?: string) {
  return {jobId: row?.id ?? jobId, logoUrl: (row?.companies??row?.training_providers)?.logo_url, workMode: row?.work_mode, contractType: row?.contract_type};
}

async function loadApplied(supabase: SupabaseClient<Database>, ownerId: string, page: number) {
  const query = supabase.from("job_applications")
    .select(`id, job_id, status, created_at, jobs(${jobColumns()}${jobFormV23Columns()})`, {count: "exact"}).eq("applicant_profile_id", ownerId)
    .order("created_at", { ascending: false }).order("id", { ascending: false });
  let response = await query.range(...range(page));
  if (page > 1 && response.error?.code === "PGRST103") {
    const first = await query.range(0, 0);
    if (first.error) throw new Error("Could not load your jobs.");
    response = {...first, data: []};
  }
  if (response.error) throw new Error("Could not load applications.");
  const rows = (response.data ?? []) as { id: string; job_id: string; status: string; created_at: string; jobs: JobRow | null }[];
  return {...section("applied", "Applied", "Applications you sent through Weldoo.", page, rows.slice(0, PROFILE_TAB_PAGE_SIZE).map((row) => ({
    ...jobActivity(row.jobs, row.job_id), id: row.id, title: row.jobs?.title ?? "Job no longer available", subtitle: row.jobs?.display_company_name ?? (row.jobs?.companies??row.jobs?.training_providers)?.name,
    location: row.jobs?.location, href: row.jobs?.status === "published" ? `/jobs/${row.jobs.id}` : null, status: labels[row.status] ?? row.status, date: row.created_at,
  })), rows.length), total: response.count ?? null};
}

async function loadSavedJobs(supabase: SupabaseClient<Database>, ownerId: string, page: number) {
  const query = supabase.from("saved_items")
    .select(`id, job_id, created_at, jobs(${jobColumns()}${jobFormV23Columns()})`, {count: "exact"}).eq("profile_id", ownerId).eq("item_type", "job")
    .order("created_at", { ascending: false }).order("id", { ascending: false });
  let response = await query.range(...range(page));
  if (page > 1 && response.error?.code === "PGRST103") {
    const first = await query.range(0, 0);
    if (first.error) throw new Error("Could not load your jobs.");
    response = {...first, data: []};
  }
  if (response.error) throw new Error("Could not load saved jobs.");
  const rows = (response.data ?? []) as { id: string; job_id: string; created_at: string; jobs: JobRow | null }[];
  return {...section("savedJobs", "Saved", "Opportunities you saved for later.", page, rows.slice(0, PROFILE_TAB_PAGE_SIZE).map((row) => ({
    ...jobActivity(row.jobs, row.job_id), id: row.id, title: row.jobs?.title ?? "Job no longer available", subtitle: row.jobs?.display_company_name ?? (row.jobs?.companies??row.jobs?.training_providers)?.name,
    location: row.jobs?.location, href: row.jobs?.status === "published" ? `/jobs/${row.jobs.id}` : null,
    status: "Saved" + (row.jobs && row.jobs.status !== "published" ? ` · ${labels[row.jobs.status] ?? row.jobs.status}` : ""), date: row.created_at,
  })), rows.length), total: response.count ?? null};
}

async function loadCreatedJobs(supabase: SupabaseClient<Database>, ownerId: string, page: number, school = false) {
  const { data: entity, error: entityError } = await supabase.from(school ? "training_providers" : "companies").select("id").eq("owner_profile_id", ownerId).maybeSingle();
  if (entityError) throw new Error("Could not load your company.");
  if (!entity) return {...section("createdJobs", "Posted", "Offers created by your company.", page, [], 0), total: 0};
  const query = supabase.from("jobs").select(jobColumns()+jobFormV23Columns(), {count: "exact"}).eq(school ? "training_provider_id" : "company_id", (entity as { id: string }).id).neq("status","removed")
    .order("created_at", { ascending: false }).order("id", { ascending: false });
  let response = await query.range(...range(page));
  if (page > 1 && response.error?.code === "PGRST103") {
    const first = await query.range(0, 0);
    if (first.error) throw new Error("Could not load your jobs.");
    response = {...first, data: []};
  }
  if (response.error) throw new Error("Could not load company jobs.");
  const rows = (response.data ?? []) as JobRow[];
  return {...section("createdJobs", "Posted", "Offers created by your company.", page, rows.slice(0, PROFILE_TAB_PAGE_SIZE).map((row) => ({
    ...jobActivity(row), jobId:row.id,...(jobApplicantsEnabled()?{applicantCount:row.job_applications?.[0]?.count??0}:{}),jobStatus:row.status,hidden:Boolean(row.hidden_previous_status),jobActionsAvailable:jobVisibilityEnabled(), id: row.id, title: row.title, subtitle: row.display_company_name ?? (row.companies??row.training_providers)?.name, location: row.location, status: labels[row.hidden_previous_status??row.status] ?? row.status,
    href: row.status === "published" ? `/jobs/${row.id}` : `/company/jobs?job=${row.id}`, managementHref: `/company/jobs?job=${row.id}`, date: row.created_at,
  })), rows.length), total: response.count ?? null};
}

async function loadCourseActivity(supabase: SupabaseClient<Database>, ownerId: string, page: number, key: "interested" | "saved", isEvents: boolean) {
  const table = key === "interested" ? "course_event_interests" : "saved_items";
  let query = supabase.from(table).select(`id, created_at, course_events!inner(${courseColumns}${isEvents&&eventCoversEnabled()?", cover_path":""})`, { count: "exact" }).eq("profile_id", ownerId);
  if (key === "saved") query = query.eq("item_type", "course_event");
  query = isEvents ? query.eq("course_events.type", "sector_event") : query.neq("course_events.type", "sector_event");
  let response = await query.order("created_at", { ascending: false }).order("id", { ascending: false }).range(...range(page));
  if (page > 1 && response.error?.code === "PGRST103") {
    // Exact counts make PostgREST reject offsets past the last row. Recover the
    // same owner's total with a bounded first-row read, keeping this page empty.
    const first = await query.range(0, 0);
    if (first.error) throw new Error("Could not load your courses and events.");
    response = { ...first, data: [] };
  }
  const { data, error, count } = response;
  if (error) throw new Error("Could not load your courses and events.");
  const rows = (data ?? []) as { id: string; created_at: string; course_events: CourseRow }[];
  return { ...section(key, key === "interested" ? "Interested" : "Saved", key === "interested" ? "Interest recorded in Weldoo. This does not confirm registration or enrolment." : "Items you saved for later.", page, rows.slice(0, PROFILE_TAB_PAGE_SIZE).map((row) => ({
    id: row.id, title: row.course_events.title, subtitle: row.course_events.training_providers?.name,
    ...(isEvents ? eventPresentation(row.course_events) : {coverHref:eventCoverHref(row.course_events.cover_path),location:row.course_events.location,courseId:row.course_events.id,courseType:row.course_events.type,duration:row.course_events.duration_text}), href: row.course_events.status === "published" ? courseHref(row.course_events) : null, status: (key === "interested" ? "Interested" : "Saved") + (row.course_events.status !== "published" ? ` · ${labels[row.course_events.status] ?? row.course_events.status}` : ""), date: row.course_events.starts_at,
  })), rows.length), total: count ?? null };
}

async function loadCreatedCourses(supabase: SupabaseClient<Database>, ownerId: string, page: number, isEvents: boolean,company=false) {
  const { data: entity, error: entityError } = await supabase.from(company?"companies":"training_providers").select("id").eq("owner_profile_id", ownerId).maybeSingle();
  if (entityError) throw new Error("Could not load your training provider.");
  if (!entity) return { ...section("created", isEvents ? "Created events" : "Created courses", "Items created by your organisation.", page, [], 0), total: 0 };
  let query = supabase.from("course_events").select(courseColumns+((isEvents&&eventVisibilityEnabled()||!isEvents&&academyCatalogEnabled())?", hidden_previous_status":"")+((isEvents&&eventCoversEnabled()||!isEvents&&academyCatalogEnabled())?", cover_path":""), { count: "exact" }).eq(company?"company_id":"training_provider_id", (entity as { id: string }).id);
  query = isEvents ? query.eq("type", "sector_event") : query.neq("type", "sector_event");
  let response = await query.order("created_at", { ascending: false }).order("id", { ascending: false }).range(...range(page));
  if (page > 1 && response.error?.code === "PGRST103") {
    const first = await query.range(0, 0);
    if (first.error) throw new Error("Could not load your created items.");
    response = { ...first, data: [] };
  }
  const { data, error, count } = response;
  if (error) throw new Error("Could not load your created items.");
  const rows = (data ?? []) as CourseRow[];
  return { ...section("created", isEvents ? "Created events" : "Created courses", "Items created by your organisation. Manage publishing and interests in Academy management.", page, rows.slice(0, PROFILE_TAB_PAGE_SIZE).map((row) => ({
    id: row.id, title: row.title, status: labels[row.hidden_previous_status??row.status] ?? row.status,
    href: row.status === "published" ? courseHref(row) : (isEvents&&company)||(!isEvents&&academyCatalogEnabled())?null:isEvents ? `/training-provider/academy?item=${row.id}` : `/training-provider/academy?scope=courses&item=${row.id}`, date: row.starts_at,
    ...(isEvents ? {...eventPresentation(row),managementHref:`/training-provider/academy?item=${row.id}`} : {hidden:Boolean(row.hidden_previous_status),coverHref:eventCoverHref(row.cover_path),location:row.location,courseId:row.id,courseType:row.type,duration:row.duration_text,managementHref:`/training-provider/academy?scope=courses&item=${row.id}`}),
  })), rows.length), total: count ?? null };
}

async function loadEnrolledCourses(supabase:SupabaseClient<Database>,ownerId:string,page:number){
 const query=supabase.from('course_enrollments' as never).select('id,course_id,created_at,course_events!inner(id,title,type,status,duration_text,cover_path,course_curricula(chapters))',{count:'exact'}).eq('profile_id',ownerId).eq('course_events.status','published').order('created_at',{ascending:false}).order('id',{ascending:false});
 let response=await query.range(...range(page));if(page>1&&response.error?.code==='PGRST103'){const first=await query.range(0,0);if(first.error)throw new Error('Could not load enrolled courses.');response={...first,data:[]};}
 if(response.error)throw new Error('Could not load enrolled courses.');
 type Enrolled={id:string;course_id:string;course_events:{id:string;title:string;type:string;status:string;duration_text:string|null;cover_path:string|null;course_curricula:{chapters:{lessons:{id:string}[]}[]}|null}};
 const rows=(response.data??[]) as unknown as Enrolled[],visible=rows.slice(0,PROFILE_TAB_PAGE_SIZE);
 const progress=visible.length?await supabase.from('course_lesson_progress' as never).select('course_id,lesson_id,completed_at').eq('profile_id',ownerId).in('course_id',visible.map(r=>r.course_id)):{data:[],error:null};
 if(progress.error)throw new Error('Could not load course progress.');
 const completed=(progress.data??[]) as {course_id:string;lesson_id:string;completed_at:string}[];
 return {...section('enrolled','Enrolled','',page,visible.map(row=>{const c=row.course_events,parsed=curriculumSchema.safeParse(c.course_curricula?.chapters),lessons=parsed.success?parsed.data.flatMap(ch=>ch.lessons.map(l=>l.id)):[],done=new Set(completed.filter(p=>p.course_id===c.id).map(p=>p.lesson_id));return {id:row.id,title:c.title,completedAt:completed.filter(p=>p.course_id===c.id&&lessons.includes(p.lesson_id)).map(p=>p.completed_at).sort().at(-1)??null,courseId:c.id,courseType:c.type,duration:c.duration_text,coverHref:eventCoverHref(c.cover_path),href:`/academy/${c.id}`,status:lessons.length>0&&lessons.every(id=>done.has(id))?'Completed':'In progress'};}),rows.length),total:response.count??null};
}

// A caller-provided profile/role never authorizes reading its private activity.
// Authenticate again at the data boundary, and constrain every query to that owner.
export async function getOwnProfileTabData(supabase: SupabaseClient<Database>, ownerId: string, profileType: OwnProfileType, selection: ProfileTabSelection): Promise<OwnProfileTabData | null> {
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError) throw new Error("Could not verify your session.");
  if (!user || user.id !== ownerId) return null;
  const { data: profile, error: profileError } = await supabase.from("profiles").select("id, profile_type, status, onboarding_completed").eq("id", user.id).maybeSingle();
  if (profileError) throw new Error("Could not verify your profile.");
  const account = profile as Pick<Tables<"profiles">, "profile_type" | "status" | "onboarding_completed"> | null;
  if (!account || account.profile_type !== profileType || account.status !== "active" || !account.onboarding_completed) return null;
  if (selection.tab === "about" || selection.tab === "activity") return { sections: [] };
  if (selection.tab === "people") return loadPeople(supabase, user.id, selection.pages.people ?? 1);
  if (selection.tab === "jobs") {
    const sections = await Promise.all([
      ...(profileType === "professional" ? [loadApplied(supabase, user.id, selection.pages.applied ?? 1)] : []),
      ...((profileType === "company" || (profileType === "training_provider" && jobFormV23Enabled())) ? [loadCreatedJobs(supabase, user.id, selection.pages.createdJobs ?? 1, profileType === "training_provider")] : []),
      loadSavedJobs(supabase, user.id, selection.pages.savedJobs ?? 1),
    ]);
    return { ownerType: profileType, sections, management: (profileType === "company" || (profileType === "training_provider" && jobFormV23Enabled())) ? [{ href: jobFormV23Enabled() ? "/jobs/create" : "/company/jobs", label: "Post a job" }] : [] };
  }
  const isEvents = selection.tab === "events";
  const sections = await Promise.all([
    ...((profileType === "training_provider"||(isEvents||academyCatalogEnabled())&&profileType==="company") ? [loadCreatedCourses(supabase, user.id, selection.pages.created ?? 1, isEvents,profileType==="company")] : []),
    !isEvents&&academyCatalogEnabled()?loadEnrolledCourses(supabase,user.id,selection.pages.enrolled??1):loadCourseActivity(supabase, user.id, selection.pages.interested ?? 1, "interested", isEvents),
    loadCourseActivity(supabase, user.id, selection.pages.saved ?? 1, "saved", isEvents),
  ]);
  if (isEvents && profileType === "company") return {ownerType:profileType, sections, management:[{href:"/events/create",label:"Create event"}]};
  return {ownerType:profileType, sections, management: !isEvents&&academyCatalogEnabled()?(profileType!=="professional"?[{href:"/academy/create",label:"Create course"}]:[]):profileType === "training_provider" ? [...(isEvents ? [{href:"/events/create",label:"Create event"}] : [{href:"/training-provider/academy?scope=courses",label:"Create course"}]), { href: isEvents ? "/training-provider/academy" : "/training-provider/academy?scope=courses", label: isEvents ? "Manage courses and events" : "Manage courses" }, { href: "/training-provider/academy/interests", label: "Review interests" }] : [] };
}
