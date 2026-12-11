import { featureEnabled } from "@/lib/features";
import {currentFreemium} from "@/lib/plans/freemium";
import {freemiumJob} from "@/lib/jobs/freemium";
import {JobMatchHighlight} from "@/components/jobs/job-match";
import {readJobMatches,type JobMatch} from "@/lib/jobs/matching";
import { HiddenEmployerIcon } from "@/components/jobs/job-detail-logo";
import {JobDetailPanel} from "@/components/jobs/job-detail-panel";
import { MobileCreateLink } from "@/components/ui/mobile-controls";
import { jobFormV23Enabled } from "@/lib/jobs/form-v23";
import { JobMobileDetail } from "@/components/jobs/job-mobile-detail";
import { FilterDropdown, type FilterDropdownOption } from "@/components/jobs/jobs-filter-dropdown";
import { jobsSalaryEnabled, JOB_SALARY_BANDS } from "@/lib/jobs/salary";
import { JobsAdvancedFilter } from "@/components/jobs/jobs-advanced-filter";
import { jobsTechnicalEnabled } from "@/lib/jobs/technical";
import { PROFESSIONAL_ROLES, skillDisplayLabel } from "@/lib/constants/profile-skills";
import { formatJobSalary as formatSalary, companyJobHref } from "@/lib/jobs/presentation";
import { SKILL_CATALOG } from "@/lib/constants/profile-skills";
import { z } from "zod";
import type { Metadata } from "next";
import Link from "next/link";

import { JobSearchFilter } from "@/components/jobs/job-search-filter";
import { EmptyState } from "@/components/ui";
import { getAppShellIdentity } from "@/lib/auth/session";
import {
  getApplicationForCurrentUser,
  getSavedJobForCurrentUser,
} from "@/lib/jobs/applications";
import {
  getJobsHref,
  getJobsListing,
  hasActiveJobFilters,
  getPublishedJobById,
  
  parseJobFilters,
  type JobFilters,
  type JobListItem,
} from "@/lib/jobs/queries";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  description: "Browse industrial, technical, product, and welding job opportunities on Weldoo.",
  title: "Jobs | Weldoo",
};

type JobsPageProps = {
  searchParams: Promise<{
    area?: string | string[];
    company?: string;
    contractType?: string | string[];
    experience?: string;
    location?: string | string[];
    salary?: string | string[];
    role?: string | string[];
    welderType?: string | string[];
    position?: string | string[];
    inspection?: string | string[];
    process?: string | string[];
    material?: string | string[];
    page?: string;
    q?: string;
    travel?: string;
    workMode?: string | string[];
    job?: string;
  }>;
};

const contractTypeLabels: Record<string, string> = {
  contract: "Contract",
  freelance: "Freelance",
  internship: "Internship",
  full_time: "Full-time",
  part_time: "Part-time",
  temporary: "Temporary",
};

const workModeLabels: Record<string, string> = {
  hybrid: "Hybrid",
  on_site: "On-site",
  remote: "Remote",
};


function formatPostedDate(value: string | null, fallback: string) {
  const date = new Date(value ?? fallback);
  const diffMs = Date.now() - date.getTime();
  const diffMinutes = Math.max(0, Math.floor(diffMs / 60000));
  const diffHours = Math.floor(diffMinutes / 60);
  const diffDays = Math.floor(diffHours / 24);
  const diffWeeks = Math.floor(diffDays / 7);
  const diffMonths = Math.floor(diffDays / 30);

  if (diffMinutes < 1) return "just now";
  if (diffMinutes < 60) return `${diffMinutes} min ago`;
  if (diffHours < 24) return `${diffHours} ${diffHours === 1 ? "hour" : "hours"} ago`;
  if (diffDays < 7) return `${diffDays} ${diffDays === 1 ? "day" : "days"} ago`;
  if (diffWeeks < 5) return `${diffWeeks} ${diffWeeks === 1 ? "week" : "weeks"} ago`;
  return `${diffMonths} ${diffMonths === 1 ? "month" : "months"} ago`;
}



function clearFilterHref(filters: JobFilters, key: keyof JobFilters) {
  return getJobsHref({ ...filters, page:1, [key]: undefined });
}

type MultiFilterKey = "salaryBands" | "roles" | "welderTypes" | "positions" | "inspectionMethods" | "areas" | "contractTypes" | "locations" | "workModes" | "processes" | "materials";

function toggleFilterValueHref(
  filters: JobFilters,
  key: MultiFilterKey,
  value: string,
) {
  const current = (filters[key] ?? []) as string[];
  const next = current.includes(value)
    ? current.filter((item) => item !== value)
    : [...current, value];

  return getJobsHref({
    ...filters,
    page: 1,
    [key]: next.length ? next : undefined,
  });
}

function removeFilterValueHref(
  filters: JobFilters,
  key: MultiFilterKey,
  value: string,
) {
  const current = (filters[key] ?? []) as string[];

  return getJobsHref({
    ...filters,
    page: 1,
    [key]: current.filter((item) => item !== value),
  });
}

function getDynamicLocationOptions(
  jobs: JobListItem[],
  selectedLocations: string[] = [],
  availableLocations: string[] = [],
) {
  const locationMap = new Map<string, string>();

  [...selectedLocations, ...availableLocations, ...jobs.flatMap((job) => [job.location, job.company?.location])]
    .filter((location): location is string => Boolean(location?.trim()))
    .forEach((location) => {
      const normalized = location.trim();
      const key = normalized.toLowerCase();

      if (!locationMap.has(key)) {
        locationMap.set(key, normalized);
      }
    });

  return [...locationMap.values()].sort((a, b) => a.localeCompare(b));
}



function LocationIcon({ className = "h-3 w-3" }: { className?: string }) {
  return (
    <svg aria-hidden="true" className={className} fill="none" viewBox="0 0 24 24">
      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
      <circle cx="12" cy="10" r="3" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
    </svg>
  );
}





function ActiveFilterPills({ filters }: { filters: JobFilters }) {
  const pills: Array<{ href: string; label: string }> = [];

  pills.push(
    ...(filters.salaryBands ?? []).map(value=>({href:removeFilterValueHref(filters,"salaryBands",value),label:`Salary: ${JOB_SALARY_BANDS.find(band=>band.value===value)?.label}`})),
    ...(filters.roles ?? []).map(value=>({href:removeFilterValueHref(filters,"roles",value),label:PROFESSIONAL_ROLES.find(role=>role.value===value)?.label ?? value})),
    ...(filters.welderTypes ?? []).map(value=>({href:removeFilterValueHref(filters,"welderTypes",value),label:skillDisplayLabel("welder_type",value)})),
    ...(filters.positions ?? []).map(value=>({href:removeFilterValueHref(filters,"positions",value),label:skillDisplayLabel("welding_position",value)})),
    ...(filters.inspectionMethods ?? []).map(value=>({href:removeFilterValueHref(filters,"inspectionMethods",value),label:skillDisplayLabel("inspection_method",value)})),
    ...(filters.processes ?? []).map(value=>({href:removeFilterValueHref(filters,"processes",value),label:skillDisplayLabel("welding_process",value)})),
    ...(filters.materials ?? []).map(value=>({href:removeFilterValueHref(filters,"materials",value),label:skillDisplayLabel("material",value)})),
    ...(filters.areas ?? []).map((area) => ({
      href: removeFilterValueHref(filters, "areas", area),
      label: area,
    })),
    ...(filters.locations ?? []).map((location) => ({
      href: removeFilterValueHref(filters, "locations", location),
      label: location,
    })),
    ...(filters.contractTypes ?? []).map((contractType) => ({
      href: removeFilterValueHref(filters, "contractTypes", contractType),
      label: contractTypeLabels[contractType] ?? contractType,
    })),
    ...(filters.workModes ?? []).map((workMode) => ({
      href: removeFilterValueHref(filters, "workModes", workMode),
      label: workModeLabels[workMode] ?? workMode,
    })),
  );

  if (filters.query) {
    pills.push({ href: clearFilterHref(filters, "query"), label: `Search: ${filters.query}` });
  }

  if (filters.travelRequired === "true") {
    pills.push({ href: clearFilterHref(filters, "travelRequired"), label: "Travel required" });
  }

  if (filters.experienceLevel) {
    pills.push({
      href: clearFilterHref(filters, "experienceLevel"),
      label: `Experience: ${filters.experienceLevel}`,
    });
  }

  if (filters.company) {
    pills.push({ href: clearFilterHref(filters, "company"), label: `Company: ${filters.company}` });
  }

  if (!pills.length) return null;

  return (
    <div className="mb-torch-12 flex flex-wrap gap-torch-6 torch-mobile:px-torch-16">
      {pills.map((pill) => (
        <Link
          className="inline-flex h-[26px] items-center gap-torch-6 rounded-full border border-weldoo-indigo/20 bg-weldoo-indigo/[0.08] px-torch-12 text-xs font-semibold text-weldoo-indigo"
          href={pill.href}
          key={`${pill.label}-${pill.href}`}
        >
          {pill.label}
          <span className="text-sm leading-none opacity-70">x</span>
        </Link>
      ))}

    </div>
  );
}

function JobLogo({ job }: { job: JobListItem }) {
  const company = job.company;
  const initial = company?.name?.slice(0, 1).toUpperCase() ?? "W";

  return (
    <div className="flex h-[46px] w-[46px] shrink-0 items-center justify-center overflow-hidden rounded-torch-sm border border-weldoo-border-light bg-white text-xl font-extrabold text-weldoo-indigo data-[hidden]:bg-weldoo-bg-strong data-[hidden]:text-weldoo-muted" data-hidden={job.employerHidden || undefined}>
      {job.employerHidden ? <HiddenEmployerIcon/> : company?.logo_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img alt="" className="h-full w-full object-contain" src={company.logo_url} />
      ) : (
        initial
      )}
    </div>
  );
}

function JobCard({
  match,
  active,
  activeDesktopOnly = false,
  job,
  href,
}: {
  href: string;
  active: boolean;
  match?:JobMatch;
  activeDesktopOnly?: boolean;
  job: JobListItem;
}) {
  const salary = formatSalary(job);
  const searchText = [
    job.title,
    job.description,
    job.location,
    job.company?.name,
    job.company?.location,
    job.company?.sector,
    job.area,
    job.experience_level,
    workModeLabels[job.work_mode ?? ""],
    contractTypeLabels[job.contract_type ?? ""],
    ...job.skills,
    ...job.tools,
    ...job.welding_processes,
    ...job.materials,
    ...job.required_certifications,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  return (
    <Link
      className={[
        "group relative flex items-start gap-torch-12 torch-mobile:rounded-torch-lg torch-mobile:border-0 torch-mobile:bg-white torch-mobile:p-torch-14 border-b border-weldoo-border-light px-torch-16 py-torch-14 transition hover:bg-weldoo-bg-strong torch-wide:px-[18px]",
        active && activeDesktopOnly
          ? "torch-wide:bg-[rgba(58,58,252,.11)] torch-wide:before:absolute torch-wide:before:bottom-0 torch-wide:before:left-0 torch-wide:before:top-0 torch-wide:before:w-[3px] torch-wide:before:rounded-r-sm torch-wide:before:bg-weldoo-indigo"
          : "",
        active && !activeDesktopOnly
          ? "torch-wide:bg-[rgba(58,58,252,.11)] torch-wide:before:absolute torch-wide:before:bottom-0 torch-wide:before:left-0 torch-wide:before:top-0 torch-wide:before:w-[3px] torch-wide:before:rounded-r-sm torch-wide:before:bg-weldoo-indigo"
          : "",
      ].join(" ")}
      data-job-card
      data-search-text={searchText}
      href={href}
    >
      <JobLogo job={job} />
      <div className="min-w-0 flex-1">
        <h2 className="mb-[3px] line-clamp-2 torch-wide:line-clamp-1 text-size-body-long font-bold text-weldoo-ink transition group-hover:text-weldoo-indigo" title={job.title}>
          {job.title}
        </h2>
        <p className="mb-px text-size-meta font-medium text-weldoo-ink">
          {job.employerHidden?<span className="select-none blur-sm">Company Name</span>:job.company?.name ?? "Weldoo company"}
        </p>
        <p className="mb-[5px] flex items-center gap-torch-4 text-[12px] text-weldoo-muted">
          <LocationIcon className="h-3 w-3 shrink-0" />
          <span>
            {job.location ?? job.company?.location ?? "Location not set"}
          </span>
        </p>
        {salary ? <p className="mb-torch-4 text-[12px] font-semibold text-weldoo-slate">{salary}</p> : null}
        <p className="mt-[5px] text-[11px] text-weldoo-muted">
          {formatPostedDate(job.published_at, job.created_at)}
        </p>
        <JobMatchHighlight match={match}/>
      </div>
    </Link>
  );
}

export default async function JobsPage({ searchParams }: JobsPageProps) {
  const params = await searchParams;
  const filters = parseJobFilters(params);
  const supabase = await createSupabaseServerClient();
  const [appShellAuth, result, free] = await Promise.all([getAppShellIdentity(), getJobsListing(supabase, filters).catch(() => null),currentFreemium()]);
  const listing=free&&result?{...result,items:result.items.map(freemiumJob)}:result;
  if (!listing) return <><main className="mx-auto max-w-[1128px] px-torch-16 py-torch-32"><h1 className="text-xl font-bold">Could not load Jobs</h1><p className="mt-torch-8 text-sm text-weldoo-muted">Your filters are preserved. Please try again.</p><a className="mt-torch-12 inline-flex min-h-11 items-center font-semibold text-weldoo-indigo" href={getJobsHref(filters)}>Reload Jobs</a></main></>;
  const rawSelectedId = Array.isArray(params.job) ? params.job[0] : params.job;
  const selectedJobId = z.string().uuid().safeParse(rawSelectedId).success ? rawSelectedId : undefined;
  const selectedJobHref = selectedJobId ? getJobsHref(filters) : null;
  const selected =
    listing.items.find((job) => job.id === selectedJobId) ??
    (selectedJobId && !hasActiveJobFilters(filters) ? await getPublishedJobById(supabase, selectedJobId) : null) ??
    (listing.items[0] ?? null);
  const selectedJob=free&&selected?freemiumJob(selected):selected;
  const [selectedApplication, selectedSavedJob, matches] = await Promise.all([
    selectedJob && appShellAuth?.profileType === "professional" && appShellAuth.profileId
      ? getApplicationForCurrentUser(supabase, selectedJob.id, appShellAuth.profileId)
      : Promise.resolve(null),
    selectedJob && appShellAuth?.profileId
      ? getSavedJobForCurrentUser(supabase, selectedJob.id, appShellAuth.profileId)
      : Promise.resolve(null),
    readJobMatches(supabase,appShellAuth,[...listing.items.map(item=>item.id),...(selectedJob?[selectedJob.id]:[])]),
  ]);
  const workModeOptions: FilterDropdownOption[] = [
    { active: Boolean(filters.workModes?.includes("remote")), href: toggleFilterValueHref(filters, "workModes", "remote"), label: "Remote" },
    { active: Boolean(filters.workModes?.includes("hybrid")), href: toggleFilterValueHref(filters, "workModes", "hybrid"), label: "Hybrid" },
    { active: Boolean(filters.workModes?.includes("on_site")), href: toggleFilterValueHref(filters, "workModes", "on_site"), label: "On-site" },
  ];
  const contractOptions: FilterDropdownOption[] = [
    { active: Boolean(filters.contractTypes?.includes("full_time")), href: toggleFilterValueHref(filters, "contractTypes", "full_time"), label: "Full-time" },
    { active: Boolean(filters.contractTypes?.includes("part_time")), href: toggleFilterValueHref(filters, "contractTypes", "part_time"), label: "Part-time" },
    { active: Boolean(filters.contractTypes?.includes("contract")), href: toggleFilterValueHref(filters, "contractTypes", "contract"), label: "Contract" },
    { active: Boolean(filters.contractTypes?.includes("freelance")), href: toggleFilterValueHref(filters, "contractTypes", "freelance"), label: "Freelance" },
  ];
  const locationOptions: FilterDropdownOption[] = getDynamicLocationOptions(
    listing.items,
    filters.locations,
    listing.locations,
  ).map((location) => ({
    active: Boolean(filters.locations?.some((item) => item.toLowerCase() === location.toLowerCase())),
    href: toggleFilterValueHref(filters, "locations", location),
    label: location,
  }));
  const salaryEnabled = jobsSalaryEnabled();
  const advancedEnabled = jobsTechnicalEnabled();
  const technicalEnabled = advancedEnabled || featureEnabled("JOBS_DISCOVERY_V21");
  const processOptions = [...new Set([...SKILL_CATALOG.welding_process.values,...listing.items.flatMap(item=>item.welding_processes),...(filters.processes??[])])].map(value=>({label:value,active:Boolean(filters.processes?.includes(value)),href:toggleFilterValueHref(filters,"processes",value)}));
  const materialOptions = [...new Set([...SKILL_CATALOG.material.values,...listing.items.flatMap(item=>item.materials),...(filters.materials??[])])].map(value=>({label:value,active:Boolean(filters.materials?.includes(value)),href:toggleFilterValueHref(filters,"materials",value)}));
  const areaOptions: FilterDropdownOption[] = ["Design", "Engineering", "Marketing", "Data", "Product"].map((area) => ({
    active: Boolean(filters.areas?.some((item) => item.toLowerCase() === area.toLowerCase())),
    href: toggleFilterValueHref(filters, "areas", area),
    label: area,
  }));

  return (
    <>
      <main className="mx-auto max-w-[1160px] px-0 pb-[calc(5rem+env(safe-area-inset-bottom))] pt-0 torch-wide:px-torch-16 torch-wide:pb-20 torch-wide:pt-[28px]">
        <div className="mb-torch-16 flex flex-wrap items-center justify-between gap-torch-12 torch-mobile:mb-0 torch-mobile:border-b torch-mobile:border-weldoo-border-light torch-mobile:bg-white torch-mobile:pt-torch-12">
          <h1 className="sr-only">
            Jobs
            <span className="ml-torch-8 text-sm font-medium text-weldoo-muted" data-jobs-results-count>
              {listing.totalCount} {listing.totalCount === 1 ? "result" : "results"}
            </span>
          </h1>

          <div className="flex w-full flex-wrap items-center gap-torch-8">
            <div className="flex min-w-0 flex-wrap items-center gap-torch-8 torch-mobile:order-1 torch-mobile:w-full torch-mobile:flex-nowrap torch-mobile:overflow-x-auto torch-mobile:px-torch-16 torch-mobile:pb-torch-10 [&>*]:shrink-0 [scrollbar-width:none]">
            {advancedEnabled ? <FilterDropdown resultCount={listing.totalCount} label="Role" activeCount={filters.roles?.length} options={PROFESSIONAL_ROLES.map(role=>({label:role.label,active:Boolean(filters.roles?.includes(role.value)),href:toggleFilterValueHref(filters,"roles",role.value)}))} clearHref={clearFilterHref(filters,"roles")}/> : <FilterDropdown resultCount={listing.totalCount} activeCount={filters.workModes?.length} clearHref={filters.workModes?.length?clearFilterHref(filters,"workModes"):undefined} label="Work mode" options={workModeOptions}/>}
            <FilterDropdown resultCount={listing.totalCount} activeCount={filters.locations?.length} clearHref={clearFilterHref(filters,"locations")} label="Location" options={locationOptions}/>
            <FilterDropdown resultCount={listing.totalCount} activeCount={filters.contractTypes?.length} clearHref={clearFilterHref(filters,"contractTypes")} label="Job type" options={contractOptions}/>
            {salaryEnabled ? <FilterDropdown resultCount={listing.totalCount} label="Salary" description="Annual salary in EUR" activeCount={filters.salaryBands?.length} options={JOB_SALARY_BANDS.map(band=>({label:band.label,active:Boolean(filters.salaryBands?.includes(band.value)),href:toggleFilterValueHref(filters,"salaryBands",band.value)}))} clearHref={clearFilterHref(filters,"salaryBands")}/> : null}
            {!advancedEnabled && technicalEnabled ? <><FilterDropdown resultCount={listing.totalCount} activeCount={filters.processes?.length} label="Welding processes" options={processOptions} clearHref={filters.processes?.length?clearFilterHref(filters,"processes"):undefined}/><FilterDropdown resultCount={listing.totalCount} activeCount={filters.materials?.length} label="Materials" options={materialOptions} clearHref={filters.materials?.length?clearFilterHref(filters,"materials"):undefined}/></> : null}
            {!advancedEnabled || filters.areas?.length ? <FilterDropdown resultCount={listing.totalCount} activeCount={filters.areas?.length} align="right" clearHref={filters.areas?.length?clearFilterHref(filters,"areas"):undefined} label="Area" options={areaOptions}/> : null}
            {(appShellAuth?.profileType === "company" || (jobFormV23Enabled() && appShellAuth?.profileType === "training_provider")) ? <MobileCreateLink label="Post a job" href={jobFormV23Enabled() ? `/jobs/create?returnTo=${encodeURIComponent(getJobsHref(filters))}` : companyJobHref(null,getJobsHref(filters))}/> : null}
            </div>
            <div className="torch-jobs-search-controls"><JobSearchFilter/>{advancedEnabled?<JobsAdvancedFilter filters={filters} resultCount={listing.totalCount}/>:null}</div>
            {(appShellAuth?.profileType === "company" || (jobFormV23Enabled() && appShellAuth?.profileType === "training_provider")) ? <Link className="v29-create ml-auto hidden torch-wide:inline-flex" href={jobFormV23Enabled() ? `/jobs/create?returnTo=${encodeURIComponent(getJobsHref(filters))}` : companyJobHref(null,getJobsHref(filters))}>+ Post a job</Link> : null}
          </div>
        </div>

        <ActiveFilterPills filters={filters} />

        <section aria-label="Jobs" className="torch-mobile:border-0 torch-mobile:bg-transparent torch-mobile:shadow-none torch-mobile:px-torch-16 torch-mobile:pt-torch-12 grid overflow-hidden rounded-torch-lg border border-weldoo-border-light bg-white shadow-weldoo-sm torch-wide:grid-cols-[40%_60%]">
          <div className="border-b border-weldoo-border-light torch-wide:border-b-0 torch-wide:border-r">
            {listing.items.length ? (
              <div className="torch-mobile:flex torch-mobile:flex-col torch-mobile:gap-torch-10">
                {listing.items.map((job) => (
                  <JobCard match={matches.get(job.id)}
                    active={job.id === selectedJob?.id}
                    activeDesktopOnly={!selectedJobId}
                    job={job}
                    href={`${getJobsHref(filters)}${getJobsHref(filters).includes("?") ? "&" : "?"}job=${job.id}`}
                    key={job.id}
                  />
                ))}
              </div>
            ) : (
              <div className="p-torch-24">
                <EmptyState
                  description={
                    hasActiveJobFilters(filters)
                      ? "Try clearing filters or searching for a broader skill, company, area, or location."
                      : "Published jobs will appear here once companies start posting opportunities."
                  }
                  title="No jobs match your search"
                />
                {(filters.page ?? 1)>1 ? <Link className="mt-torch-12 inline-flex min-h-11 items-center font-semibold text-weldoo-indigo" href={getJobsHref({...filters,page:1})}>Back to first page</Link> : null}
              </div>
            )}
          </div>
          <div className="hidden torch-wide:block">
            <JobDetailPanel match={selectedJob?matches.get(selectedJob.id):undefined}
              application={selectedApplication}
              auth={appShellAuth}
              isSaved={Boolean(selectedSavedJob)}
              job={selectedJob}
            />
          </div>
        </section>

        {technicalEnabled && listing.totalCount>20 ? <nav aria-label="Jobs pages" className="mt-torch-16 flex flex-wrap items-center justify-between gap-torch-12"><span className="text-sm text-weldoo-muted">Page {filters.page ?? 1} · {listing.totalCount} {listing.totalCount === 1 ? "result" : "results"}</span><div className="flex gap-torch-16">{(filters.page??1)>1 ? <Link className="inline-flex min-h-11 items-center font-semibold text-weldoo-indigo" href={getJobsHref({...filters,page:(filters.page??1)-1})}>Previous</Link> : null}{(filters.page??1)*20<listing.totalCount ? <Link className="inline-flex min-h-11 items-center font-semibold text-weldoo-indigo" href={getJobsHref({...filters,page:(filters.page??1)+1})}>Next</Link> : null}</div></nav> : null}
        {selectedJobId && selectedJob ? <JobMobileDetail returnHref={selectedJobHref??"/jobs"}>
          <JobDetailPanel match={selectedJob?matches.get(selectedJob.id):undefined} application={selectedApplication} auth={appShellAuth} isSaved={Boolean(selectedSavedJob)} job={selectedJob}/>
        </JobMobileDetail> : null}
      </main>
    </>
  );
}
