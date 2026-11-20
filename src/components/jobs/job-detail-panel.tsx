import Link from 'next/link';
import type {ReactNode} from 'react';
import {JobAttachments} from './job-attachments';
import {JobRoleChips,JobTechnicalRequirements} from './job-technical-requirements';
import {JobApplyButton} from './job-apply-button';
import {JobSaveButton} from './job-save-button';
import {jobDeadlinePassed} from '@/lib/jobs/deadlines';
import {formatJobSalary as formatSalary,jobExternalUrl} from '@/lib/jobs/presentation';
import type {JobListItem} from '@/lib/jobs/queries';
import type {getAppShellIdentity} from '@/lib/auth/session';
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

export function JobDetailPanel({
  application,
  auth,
  isSaved,
  job,
}: {
  application: { created_at: string; status: string } | null;
  auth?: Awaited<ReturnType<typeof getAppShellIdentity>>;
  isSaved: boolean;
  job: JobListItem | null;
}) {
  if (!job) return null;

  const applicationsOpen = !jobDeadlinePassed(job.application_deadline);
  const applyUrl=jobExternalUrl(job.external_apply_url);
  const salary = formatSalary(job);
  const companyName = job.company?.name ?? "Weldoo company";
  const companyLocation = job.company?.location ?? job.location;

  return (
    <div className="px-torch-20 py-torch-24 torch-mobile:pt-torch-8 torch-mobile:pb-[calc(110px+env(safe-area-inset-bottom))] torch-wide:px-torch-32 torch-wide:py-torch-24">
      <div className="mb-torch-16 flex flex-wrap items-start justify-between gap-torch-16">
        <div className="flex min-w-0 flex-1 items-center gap-torch-14">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-weldoo-border-light bg-white text-xl font-extrabold text-weldoo-indigo">
            {job.company?.logo_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img alt="" className="h-11 w-11 rounded-lg object-contain" src={job.company.logo_url} />
            ) : (
              companyName.slice(0, 1).toUpperCase()
            )}
          </div>
          <div className="min-w-0">
            <div className="break-words text-size-body font-bold text-weldoo-ink">{companyName}</div>
            <div className="mt-torch-2 flex items-center gap-torch-6 text-size-meta text-weldoo-muted">
              <LocationIcon className="h-[13px] w-[13px]" />
              <span>{companyLocation ?? "Location not set"}</span>
            </div>
          </div>
        </div>

      </div>

      <h2 className="mb-torch-8 text-2xl torch-mobile:text-size-title torch-mobile:leading-torch-1-2 font-extrabold leading-torch-1-2 tracking-[-0.4px] text-weldoo-ink">
        {job.title}
      </h2>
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

      <div data-job-actions className="mb-torch-20 flex flex-wrap items-center gap-torch-8 torch-mobile:fixed torch-mobile:inset-x-0 torch-mobile:bottom-0 torch-mobile:z-torch-sheet-cta torch-mobile:mb-0 torch-mobile:border-t torch-mobile:border-weldoo-border-light torch-mobile:bg-white torch-mobile:px-torch-20 torch-mobile:pt-torch-12 torch-mobile:pb-[calc(12px+env(safe-area-inset-bottom))] torch-mobile:flex-nowrap torch-mobile:[&>button]:h-[54px] torch-mobile:[&>button]:flex-1 torch-mobile:[&>button]:rounded-torch-cta torch-mobile:[&>button]:text-base torch-mobile:[&>a]:h-[54px] torch-mobile:[&>a]:flex-1 torch-mobile:[&>a]:rounded-torch-cta torch-mobile:[&>a]:text-base torch-mobile:[&>span>button]:h-[54px] torch-mobile:[&>span>button]:rounded-torch-cta torch-mobile:[&>span>button]:text-size-body">
        {applicationsOpen && job.application_mode !== "external" ? (
          <JobApplyButton key={`${auth?.profileId??"guest"}-${job.id}-apply`} viewerId={auth?.profileId}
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
              auth
                ? {
                    avatarUrl: auth.avatarUrl,
                    displayName: auth.displayName,
                    headline: auth.headline,
                  }
                : undefined
            }
            profileType={auth?.profileType}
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
        <JobSaveButton key={`${auth?.profileId??"guest"}-${job.id}-save-${isSaved}`} viewerId={auth?.profileId}
          initialSaved={isSaved}
          jobId={job.id}
          signedIn={Boolean(auth?.profileType)}
        />
      </div>

      <div className="my-torch-20 h-px bg-weldoo-border-light" />
      <section>
        <h3 className="mb-torch-12 text-base font-bold tracking-[-0.15px] text-weldoo-ink">
          About the role
        </h3>
        <JobRoleChips job={job}/>
        <p className="whitespace-pre-line text-sm leading-torch-1-75 text-weldoo-ink">
          {job.description}
        </p>
      </section>

      {job.responsibilities ? (
        <>
          <div className="my-torch-20 h-px bg-weldoo-border-light" />
          <section>
            <h3 className="mb-torch-12 text-base font-bold tracking-[-0.15px] text-weldoo-ink">
              What you will do
            </h3>
            <p className="whitespace-pre-line text-sm leading-torch-1-75 text-weldoo-ink">
              {job.responsibilities}
            </p>
          </section>
        </>
      ) : null}

      {job.requirements ? (
        <>
          <div className="my-torch-20 h-px bg-weldoo-border-light" />
          <section>
            <h3 className="mb-torch-12 text-base font-bold tracking-[-0.15px] text-weldoo-ink">
              Requirements
            </h3>
            <p className="whitespace-pre-line text-sm leading-torch-1-75 text-weldoo-ink">
              {job.requirements}
            </p>
          </section>
        </>
      ) : null}



      <JobTechnicalRequirements job={job} />
      <JobAttachments jobId={job.id}/>
    </div>
  );
}

