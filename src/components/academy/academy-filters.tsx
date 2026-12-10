import { FilterDropdown } from "@/components/jobs/jobs-filter-dropdown";
import Link from "next/link";
import type {ReactNode} from "react";
import {academyValues,toggleAcademyChoice,getAcademyHref,type AcademyFilters} from "@/lib/academy/queries";
import {COURSE_LANGUAGES,COURSE_ROLES,courseLanguageLabel} from "@/lib/academy/discovery";
const button="inline-flex min-h-11 cursor-pointer list-none items-center gap-torch-6 rounded-full border px-torch-12 text-xs font-semibold marker:content-none";
const menu="z-torch-raised min-w-52 max-h-[50dvh] overflow-y-auto max-w-[calc(100vw-32px)] torch-mobile:fixed torch-mobile:inset-x-4 torch-mobile:top-[calc(var(--layout-shell-header-height)+112px)] torch-wide:absolute torch-wide:left-0 torch-wide:top-12 rounded-xl border border-weldoo-border-light bg-white p-torch-8 shadow-weldoo-lg";
const types=[["online_course","Online training"],["webinar","Webinar"],["in_person_course","In person"],["workshop","Workshop"]] as const;
const levels=[["basic","Basic"],["intermediate","Intermediate"],["advanced","Advanced"]] as const;
function Popover({label,active,children,isMenu=false}:{label:string;active:boolean;children:ReactNode;isMenu?:boolean}) {
 return <details data-weldoo-popover className="group relative"><summary aria-haspopup={isMenu?"menu":undefined} className={`${button} ${active?"border-weldoo-indigo bg-weldoo-indigo/5 text-weldoo-indigo":"border-weldoo-border-light bg-white text-weldoo-slate"}`}>{label}<span aria-hidden="true">⌄</span></summary><div className={menu}>{children}</div></details>;
}
function Choices({label,field,values,filters}:{label:string;field:"type"|"level"|"role"|"language";values:ReadonlyArray<readonly[string,string]>;filters:AcademyFilters}) {
 const selected=academyValues(filters[field]);
 return <FilterDropdown label={label} activeCount={selected.length} clearHref={getAcademyHref({...filters,[field]:undefined,page:1})} options={values.map(([value,text])=>({label:text,active:selected.includes(value),href:getAcademyHref(toggleAcademyChoice(filters,field,value))}))}/>;

}
function HiddenFilters({filters,omit=[]}:{filters:AcademyFilters;omit?:string[]}) {
 const params=new URL(getAcademyHref({...filters,page:1}),"https://weldoo.local").searchParams;
 return [...params].filter(([key])=>!omit.includes(key)).map(([key,value])=><input type="hidden" name={key} value={value} key={key+":"+value}/>);
}
export function AcademyFiltersBar({filters,canCreate,enabled}:{filters:AcademyFilters;canCreate:boolean;enabled:boolean}) {
 return <div className="flex flex-wrap items-center gap-torch-6 px-torch-8 torch-wide:px-0">
 <Choices label="Type" field="type" values={types} filters={filters}/>
 {enabled?<><Popover label="Date" active={Boolean(filters.dateFrom||filters.dateTo)}><form key={getAcademyHref(filters)} action="/academy" className="space-y-torch-12 p-torch-8"><HiddenFilters filters={filters} omit={["from","to"]}/><p className="text-xs leading-torch-1-4 text-weldoo-muted">Dates in local time, including both days. Courses without a date are excluded.</p><label className="block text-xs font-semibold text-weldoo-slate">From<input className="mt-torch-4 block min-h-11 w-full min-w-0 rounded-lg border border-weldoo-border-light p-torch-8" type="date" name="from" min="1900-01-01" max={filters.dateTo??"2100-12-31"} defaultValue={filters.dateFrom}/></label><label className="block text-xs font-semibold text-weldoo-slate">To<input className="mt-torch-4 block min-h-11 w-full min-w-0 rounded-lg border border-weldoo-border-light p-torch-8" type="date" name="to" min={filters.dateFrom??"1900-01-01"} max="2100-12-31" defaultValue={filters.dateTo}/></label><div className="flex gap-torch-8"><button type="submit" className="min-h-11 rounded-full bg-weldoo-indigo px-torch-16 text-xs font-semibold text-white">Apply dates</button><Link className="inline-flex min-h-11 items-center px-torch-8 text-xs text-weldoo-muted" href={getAcademyHref({...filters,dateFrom:undefined,dateTo:undefined,page:1})}>Clear dates</Link></div></form></Popover>
 <Choices label="Level" field="level" values={levels} filters={filters}/><Choices label="Role" field="role" values={COURSE_ROLES.map(r=>[r.value,r.label])} filters={filters}/><Choices label="Language" field="language" values={COURSE_LANGUAGES.map(code=>[code,courseLanguageLabel(code)])} filters={filters}/>
 <form key={getAcademyHref(filters)} action="/academy" role="search" className="flex min-w-0 flex-1 basis-44 gap-torch-4"><HiddenFilters filters={filters} omit={["q"]}/><input aria-label="Search courses" type="search" name="q" maxLength={120} defaultValue={filters.query??""} placeholder="Search courses…" className="min-h-11 w-full min-w-0 rounded-full border border-weldoo-border-light bg-white px-torch-12 text-xs text-weldoo-slate outline-weldoo-indigo"/><button type="submit" aria-label="Search Academy" className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-full border border-weldoo-border-light bg-white text-weldoo-indigo"><svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg></button></form></>:null}
 {canCreate?<Link className="inline-flex min-h-11 items-center rounded-full bg-weldoo-indigo px-torch-16 text-xs font-semibold text-white hover:brightness-110" href={`/training-provider/academy?scope=courses&returnTo=${encodeURIComponent(getAcademyHref(filters))}`}>+ Create course</Link>:null}
 </div>;
}
