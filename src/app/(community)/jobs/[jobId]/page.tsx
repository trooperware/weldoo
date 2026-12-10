import {currentFreemium} from "@/lib/plans/freemium";
import {freemiumJob} from "@/lib/jobs/freemium";
import {JobMatchIndicator} from "@/components/jobs/job-match";
import {readJobMatches} from "@/lib/jobs/matching";
import { JobDetailLogo } from "@/components/jobs/job-detail-logo";
import { JobMobileDetail } from "@/components/jobs/job-mobile-detail";
import { JobAttachments } from "@/components/jobs/job-attachments";
import { JobRoleChips, JobTechnicalRequirements } from "@/components/jobs/job-technical-requirements";
import { jobDeadlinePassed } from "@/lib/jobs/deadlines";
import { formatJobSalary as formatSalary, jobExternalUrl, jobReturnHref, companyJobsReturn } from "@/lib/jobs/presentation";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import { JobApplyButton } from "@/components/jobs/job-apply-button";
import { JobSaveButton } from "@/components/jobs/job-save-button";
import { getAppShellIdentity } from "@/lib/auth/session";
import {
  getApplicationForCurrentUser,
  getSavedJobForCurrentUser,
} from "@/lib/jobs/applications";
import { getPublishedJobById } from "@/lib/jobs/queries";
import { createSupabaseServerClient } from "@/lib/supabase/server";

type JobDetailPageProps = {
  searchParams?: Promise<{returnTo?:string|string[]}>;
  params: Promise<{
    jobId: string;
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
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
  }).format(date);
}

function MonitorIcon({ className = "h-3 w-3" }: { className?: string }) {
  return (
    <svg aria-hidden="true" className={className} fill="none" viewBox="0 0 24 24">
      <rect height="14" rx="2" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" width="20" x="2" y="3" />
      <path d="M8 21h8M12 17v4" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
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

function EuroIcon({ className = "h-3 w-3" }: { className?: string }) {
  return (
    <svg aria-hidden="true" className={className} fill="none" viewBox="0 0 24 24">
      <path d="M14 2a6 6 0 0 0 0 12M4 9h7M4 13h7M14 22a6 6 0 0 0 0-12" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
    </svg>
  );
}

function BriefcaseIcon({ className = "h-3 w-3" }: { className?: string }) {
  return (
    <svg aria-hidden="true" className={className} fill="none" viewBox="0 0 24 24">
      <rect height="14" rx="2" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" width="20" x="2" y="7" />
      <path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
    </svg>
  );
}

function LocationIcon({ className = "h-3 w-3" }: { className?: string }) {
  return (
    <svg aria-hidden="true" className={className} fill="none" viewBox="0 0 24 24">
      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
      <circle cx="12" cy="10" r="3" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
    </svg>
  );
}



function BackIcon({ className = "h-[18px] w-[18px]" }: { className?: string }) {
  return (
    <svg aria-hidden="true" className={className} fill="none" viewBox="0 0 24 24">
      <polyline points="15 18 9 12 15 6" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
    </svg>
  );
}


function DetailPill({
  children,
  icon,
}: {
  children: string;
  icon: ReactNode;
}) {
  return (
    <span className="inline-flex min-h-[30px] max-w-full items-center gap-torch-4 rounded-2xl py-torch-4 [overflow-wrap:anywhere] border-[1.5px] border-weldoo-border px-torch-14 text-size-meta font-medium text-weldoo-ink">
      {icon}
      {children}
    </span>
  );
}

export async function generateMetadata({
  params,
}: JobDetailPageProps): Promise<Metadata> {
  const { jobId } = await params;
  const supabase = await createSupabaseServerClient();
  const [original,free]=await Promise.all([getPublishedJobById(supabase,jobId),currentFreemium()]);
  const job:typeof original & ({employerHidden?:boolean}|null)=free&&original?freemiumJob(original):original;

  if (!job) {
    return {
      title: "Job | Weldoo",
    };
  }

  return {
    description: job.description,
    title: `${job.title} | Weldoo`,
  };
}

export default async function JobDetailPage({ params, searchParams }: JobDetailPageProps) {
  const { jobId } = await params;
  const [appShellAuth, supabase] = await Promise.all([
    getAppShellIdentity(),
    createSupabaseServerClient(),
  ]);
  const [original,free]=await Promise.all([getPublishedJobById(supabase,jobId),currentFreemium()]);
  const job:typeof original & ({employerHidden?:boolean}|null)=free&&original?freemiumJob(original):original;

  if (!job) {
    notFound();
  }

  const returnTo = (await searchParams)?.returnTo;
  const returnHref = companyJobsReturn(returnTo, appShellAuth?.publicProfileHref) ?? jobReturnHref(returnTo);
  const applicationsOpen = !jobDeadlinePassed(job.application_deadline);
  const applyUrl=jobExternalUrl(job.external_apply_url);
  const salary = formatSalary(job);
  const companyName = job.company?.name ?? "Weldoo company";
  const companyLocation = job.company?.location ?? job.location;
  const application =
    appShellAuth?.profileType === "professional" && appShellAuth.profileId
      ? await getApplicationForCurrentUser(supabase, job.id, appShellAuth.profileId)
      : null;
  const savedJob = appShellAuth?.profileId
    ? await getSavedJobForCurrentUser(supabase, job.id, appShellAuth.profileId)
    : null;

  const match=(await readJobMatches(supabase,appShellAuth,[job.id])).get(job.id);
  const detail = (
        <article className="rounded-torch-lg border border-weldoo-border-light bg-white px-torch-20 py-torch-24 shadow-weldoo-sm torch-wide:px-torch-32 torch-wide:py-torch-32 torch-mobile:rounded-none torch-mobile:border-0 torch-mobile:pt-0 torch-mobile:pb-[calc(110px+env(safe-area-inset-bottom))] torch-mobile:shadow-none">
          <div className="mb-torch-16 flex flex-wrap items-start justify-between gap-torch-16">
            <div className="flex min-w-0 flex-1 items-center gap-torch-14">
              <JobDetailLogo hidden={job.employerHidden} name={companyName} src={job.company?.logo_url}/>
              <div>
                <div className="break-words text-size-body font-bold text-weldoo-ink">{job.employerHidden?<span className="select-none blur-sm">Company Name</span>:companyName}</div>
                <div className="mt-torch-2 flex items-center gap-torch-6 text-size-meta text-weldoo-muted">
                  <LocationIcon className="h-[13px] w-[13px]" />
                  <span>{companyLocation ?? "Location not set"}</span>
                </div>
              </div>
            </div>
    
          </div>

          <JobMatchIndicator match={match}/>
          <h1 className="mb-torch-8 text-2xl torch-mobile:text-size-title torch-mobile:leading-torch-1-2 font-extrabold leading-torch-1-2 tracking-[-0.4px] text-weldoo-ink">
            {job.title}
          </h1>
          <p className="mb-torch-16 text-size-meta leading-torch-1-75 text-weldoo-muted">
            Posted{" "}
            {formatPostedDate(job.published_at, job.created_at)}
          </p>

          <div className="mb-torch-20 flex flex-wrap gap-torch-8">
            {job.work_mode ? (
              <DetailPill icon={<MonitorIcon />}>
                {workModeLabels[job.work_mode]}
              </DetailPill>
            ) : null}
            {job.contract_type ? (
              <DetailPill icon={<ClockIcon />}>
                {contractTypeLabels[job.contract_type]}
              </DetailPill>
            ) : null}
            {salary ? (
              <DetailPill icon={<EuroIcon />}>
                {salary}
              </DetailPill>
            ) : null}
            {job.area ? (
              <DetailPill icon={<BriefcaseIcon />}>
                {job.area}
              </DetailPill>
            ) : null}
          </div>

          <div data-job-actions className="mb-torch-24 flex flex-wrap items-start gap-torch-8 torch-mobile:fixed torch-mobile:inset-x-0 torch-mobile:bottom-0 torch-mobile:z-torch-sheet-cta torch-mobile:mb-0 torch-mobile:border-t torch-mobile:border-weldoo-border-light torch-mobile:bg-white torch-mobile:px-torch-20 torch-mobile:pt-torch-12 torch-mobile:pb-[calc(12px+env(safe-area-inset-bottom))] torch-mobile:flex-nowrap torch-mobile:[&>button]:h-[54px] torch-mobile:[&>button]:flex-1 torch-mobile:[&>button]:rounded-torch-cta torch-mobile:[&>button]:text-base torch-mobile:[&>a]:h-[54px] torch-mobile:[&>a]:flex-1 torch-mobile:[&>a]:rounded-torch-cta torch-mobile:[&>a]:text-base torch-mobile:[&>span>button]:h-[54px] torch-mobile:[&>span>button]:rounded-torch-cta torch-mobile:[&>span>button]:text-size-body">
            {applicationsOpen && job.application_mode !== "external" ? (
              <JobApplyButton key={`${appShellAuth?.profileId??"guest"}-${job.id}-apply`} viewerId={appShellAuth?.profileId}
                existingApplication={
                  application
                    ? { createdAt: application.created_at, status: application.status }
                    : null
                }
                jobId={job.id}
                jobSummary={{
                  company: companyName,
                  location: job.location ?? companyLocation,
                  logoUrl: job.company?.logo_url,
                  title: job.title,
                }}
                profileSummary={
                  appShellAuth
                    ? {
                        avatarUrl: appShellAuth.avatarUrl,
                        displayName: appShellAuth.displayName,
                        headline: appShellAuth.headline,
                      }
                    : undefined
                }
                profileType={appShellAuth?.profileType}
              />
            ) : null}
            {(job.application_mode === "external") && applicationsOpen && applyUrl ? (
              <Link
                className="inline-flex min-h-11 items-center justify-center rounded-full bg-weldoo-indigo px-torch-20 text-size-caption font-bold text-white shadow-weldoo-md transition hover:bg-weldoo-indigo-dark"
                href={applyUrl}
                target="_blank" rel="noopener noreferrer"
              >
                Apply now
              </Link>
            ) : null}
            {!applicationsOpen ? <p className="text-sm text-weldoo-muted">Applications closed: the deadline has passed.</p> : null}
        <JobSaveButton key={`${appShellAuth?.profileId??"guest"}-${job.id}-save-${Boolean(savedJob)}`} viewerId={appShellAuth?.profileId}
              initialSaved={Boolean(savedJob)}
              jobId={job.id}
              signedIn={Boolean(appShellAuth)}
            />
          </div>

          <div className="space-y-0 border-t border-weldoo-border-light pt-torch-24">
            <section>
              <h2 className="mb-torch-12 text-base font-bold text-weldoo-ink">About the role</h2>
              <JobRoleChips job={job}/>
              <p className="whitespace-pre-line text-sm leading-torch-1-75 text-weldoo-ink">
                {job.description}
              </p>
            </section>
            {job.responsibilities ? (
              <section className="mt-torch-24 border-t border-weldoo-border-light pt-torch-24">
                <h2 className="mb-torch-12 text-base font-bold text-weldoo-ink">What you will do</h2>
                <p className="whitespace-pre-line text-sm leading-torch-1-75 text-weldoo-ink">
                  {job.responsibilities}
                </p>
              </section>
            ) : null}
            {job.requirements ? (
              <section className="mt-torch-24 border-t border-weldoo-border-light pt-torch-24">
                <h2 className="mb-torch-12 text-base font-bold text-weldoo-ink">Requirements</h2>
                <p className="whitespace-pre-line text-sm leading-torch-1-75 text-weldoo-ink">
                  {job.requirements}
                </p>
              </section>
            ) : null}

            <JobTechnicalRequirements job={job} />
      {!job.employerHidden&&<JobAttachments jobId={job.id}/>}
          </div>
        </article>
  );

  return (
    <>
      <main className="hidden torch-wide:block mx-auto max-w-[900px] px-torch-16 pb-[calc(5rem+env(safe-area-inset-bottom))] pt-torch-24 torch-wide:px-torch-24 torch-wide:px-torch-32 torch-wide:pb-20 torch-mobile:pb-[calc(110px+env(safe-area-inset-bottom))]">
        <Link
          className="mb-torch-16 inline-flex min-h-11 items-center gap-torch-6 text-size-meta font-semibold text-weldoo-muted transition hover:text-weldoo-indigo"
          href={returnHref}
        >
          <BackIcon />
          {returnHref === "/jobs" || returnHref.startsWith("/jobs?") ? "Back to jobs" : "Back to My Jobs"}
        </Link>
        {detail}
      </main>
      <JobMobileDetail returnHref={returnHref}>{detail}</JobMobileDetail>
    </>
  );
}
