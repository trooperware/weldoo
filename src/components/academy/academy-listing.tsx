import {createHash} from "node:crypto";
import {AcademyCard} from "@/components/academy/academy-card";
import {AcademyCourseStream} from "@/components/academy/academy-course-stream";
import {academyCatalogEnabled} from "@/lib/academy/catalog";
import {AcademyFiltersV23} from "@/components/academy/academy-filters-v23";
import { AcademyFiltersBar } from "@/components/academy/academy-filters";
import { ACADEMY_PAGE_SIZE, COURSE_ROLES, courseLanguageLabel } from "@/lib/academy/discovery";
import Link from "next/link";

import { EmptyState } from "@/components/ui";
import {
  academyValues, toggleAcademyChoice,
  getAcademyHref,
  hasActiveAcademyFilters,
  type AcademyFilters,
  type AcademyItem,
} from "@/lib/academy/queries";

type AcademyListingProps = {
  filters: AcademyFilters;
  items: AcademyItem[];
  canCreate?: boolean;
  totalCount:number;
  page?:number;
  paginated?:boolean;
};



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

function clearFilterHref(filters: AcademyFilters, key: keyof AcademyFilters) {
  return getAcademyHref({ ...filters, [key]: undefined, page:1 });
}

function ActiveFilterPills({filters}: {filters:AcademyFilters}) {
  const pills: Array<[keyof AcademyFilters,string,string?]> = [];
  if(filters.dateFrom)pills.push(["dateFrom",`From: ${filters.dateFrom}`]);
  if(filters.dateTo)pills.push(["dateTo",`To: ${filters.dateTo}`]);
  for(const key of ["role","language","type","level"] as const) {
    for(const value of academyValues(filters[key])) {
      const label=key==="role"?COURSE_ROLES.find(r=>r.value===value)?.label:key==="language"?courseLanguageLabel(value):key==="type"?typeBadgeLabels[value]:levelLabels[value as keyof typeof levelLabels];
      pills.push([key,label??value,getAcademyHref(toggleAcademyChoice(filters,key,value))]);
    }
  }
  if(filters.query)pills.push(["query",`Search: ${filters.query}`]);
  for(const key of ["location","process","topic","provider"] as const)if(filters[key])pills.push([key,`${key[0].toUpperCase()+key.slice(1)}: ${filters[key]}`]);
  if(!pills.length)return null;
  return <div className="flex flex-wrap gap-torch-6 px-torch-8 torch-wide:px-0">{pills.map(([key,label,href])=><Link aria-label={`Remove ${label} filter`} className="inline-flex min-h-11 max-w-full items-center gap-torch-8 rounded-full border border-weldoo-indigo/20 bg-weldoo-indigo/5 px-torch-12 text-xs font-semibold text-weldoo-indigo [overflow-wrap:anywhere]" href={href??clearFilterHref(filters,key)} key={href??key}>{label}<span aria-hidden="true">×</span></Link>)}<Link className="inline-flex min-h-11 items-center px-torch-8 text-xs font-semibold text-weldoo-muted" href="/academy">Clear all</Link></div>;
}

export function AcademyListing({filters,items,totalCount,page=1,paginated=false,canCreate=false}:AcademyListingProps) {
  // Refresh replaces server data but preserves client pagination state. Remount
  // when that data changes so newly published or edited courses appear at once.
  const streamKey = createHash("sha256").update(JSON.stringify([getAcademyHref(filters),page,totalCount,items])).digest("hex");
  return <div className="flex min-w-0 flex-col gap-torch-16">
    <h1 className={academyCatalogEnabled() ? "sr-only" : "torch-mobile:sr-only px-torch-8 text-lg font-extrabold tracking-[-0.3px] text-weldoo-ink torch-wide:px-0"}>Academy <span className="ml-torch-4 text-xs font-medium text-weldoo-muted">{totalCount} {totalCount===1?"course":"courses"}{!paginated?" shown":""}</span></h1>
    {academyCatalogEnabled()?<AcademyFiltersV23 totalCount={totalCount} filters={filters} canCreate={canCreate}/>:<AcademyFiltersBar filters={filters} canCreate={canCreate} enabled={paginated}/>}
    {filters.invalid?<p role="status" className="px-torch-8 text-xs text-weldoo-muted">Some filters were invalid and have been reset. Dates must be valid local dates in order, between 1900 and 2100.</p>:null}
    {!academyCatalogEnabled()?<ActiveFilterPills filters={filters}/>:null}
    {!paginated && items.length===100?<p className="px-torch-8 text-xs leading-torch-1-4 text-weldoo-muted">Showing the first 100 courses. Refine your filters to see a smaller selection.</p>:null}
    {academyCatalogEnabled()&&items.length?<AcademyCourseStream key={streamKey} initialItems={items} totalCount={totalCount} filters={filters} initialPage={page}/>:items.length ? <section aria-label="Academy courses" className={`${academyCatalogEnabled()?"v23-academy-grid ":""}grid grid-cols-2 gap-torch-8 px-torch-8 torch-wide:gap-torch-16 torch-wide:px-0 torch-desktop:grid-cols-3`}>{items.map(item=><AcademyCard item={item} returnHref={getAcademyHref(filters)} key={item.id}/>)}</section>:<section className="mx-torch-8 rounded-2xl border border-weldoo-border-light bg-white p-torch-24 torch-wide:mx-0"><EmptyState title={totalCount>0?"No courses on this page":"No courses match your search"} description={totalCount>0?"Choose an earlier page to see matching courses.":hasActiveAcademyFilters(filters)?"Try clearing filters to see more courses.":"Courses will appear here when training providers publish them."}/>{hasActiveAcademyFilters(filters)?<Link className="mt-torch-12 inline-flex min-h-11 items-center text-sm font-semibold text-weldoo-indigo" href="/academy">Clear filters</Link>:null}</section>}
    {!academyCatalogEnabled() && paginated && totalCount>0?<nav aria-label="Academy pagination" className="flex flex-wrap items-center justify-center gap-torch-12 px-torch-8 text-xs text-weldoo-slate">{page>1?<Link className="inline-flex min-h-11 items-center rounded-full border border-weldoo-border-light bg-white px-torch-16 font-semibold" rel="prev" href={getAcademyHref({...filters,page:page-1})}>Previous</Link>:null}<span aria-current="page">Page {page} of {Math.ceil(totalCount/ACADEMY_PAGE_SIZE)}</span>{page*ACADEMY_PAGE_SIZE<totalCount && page<9999?<Link className="inline-flex min-h-11 items-center rounded-full border border-weldoo-border-light bg-white px-torch-16 font-semibold" rel="next" href={getAcademyHref({...filters,page:page+1})}>Next</Link>:null}{page>Math.ceil(totalCount/ACADEMY_PAGE_SIZE)?<Link className="inline-flex min-h-11 items-center font-semibold text-weldoo-indigo" href={getAcademyHref({...filters,page:1})}>Go to first page</Link>:null}</nav>:null}
  </div>;
}
