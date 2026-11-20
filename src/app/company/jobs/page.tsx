import {jobVisibilityEnabled} from "@/lib/jobs/visibility";
import { JobManagementV23 } from "@/components/jobs/job-management-v23";
import { jobFormV23Enabled } from "@/lib/jobs/form-v23";
import { jobsSalaryEnabled } from "@/lib/jobs/salary";
import { jobsTechnicalEnabled } from "@/lib/jobs/technical";
import { CompanyJobsPagination } from "@/components/jobs/company-jobs-pagination";
import type { Metadata } from "next";
import Link from "next/link";
import { companyJobId, companyJobsReturn, companyJobHref } from "@/lib/jobs/presentation";
import { redirect } from "next/navigation";

import { AppShell } from "@/components/app/app-shell";
import { CompanyJobManager } from "@/components/jobs/company-job-manager";
import { getAppShellAuth, requireCompletedOnboarding } from "@/lib/auth/session";
import { companyJobsPage, getCompanyJobs, getOwnedJobForManagement, getOwnedCompanyForJobs } from "@/lib/jobs/company-management";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Manage jobs | Weldoo",
};

export default async function CompanyJobsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const { profile } = await requireCompletedOnboarding();

  if (profile.profile_type !== "company" && !(jobFormV23Enabled() && profile.profile_type === "training_provider")) {
    redirect("/dashboard");
  }

  const [appShellAuth, supabase] = await Promise.all([
    getAppShellAuth(),
    createSupabaseServerClient(),
  ]);
  const company = await getOwnedCompanyForJobs(supabase, profile.id,profile.profile_type);

  if (!company) {
    return (
      <AppShell auth={appShellAuth}>
        <main className="mx-auto max-w-3xl px-torch-16 py-torch-40">
          <section className="rounded-torch-lg border border-weldoo-border-light bg-white p-torch-24 shadow-weldoo-sm">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-weldoo-indigo">
              Company jobs
            </p>
            <h1 className="mt-torch-12 text-3xl font-extrabold tracking-[-0.02em] text-weldoo-ink">
              Create your company profile first
            </h1>
            <p className="mt-torch-12 text-sm leading-torch-1-4 text-weldoo-muted">
              Weldoo needs a company profile before jobs can be created and published.
            </p>
            <Link
              className="mt-torch-20 inline-flex h-10 items-center justify-center rounded-full bg-weldoo-indigo px-torch-20 text-size-meta font-semibold text-white shadow-weldoo-md"
              href="/company/edit"
            >
              Complete company profile
            </Link>
          </section>
        </main>
      </AppShell>
    );
  }

  const page = companyJobsPage(params.page);
  const requestedJobId = companyJobId(params.job);
  const result = await Promise.all([
    getCompanyJobs(supabase, company.id, page, company.ownerColumn),
    requestedJobId ? getOwnedJobForManagement(supabase, company.id, requestedJobId, company.ownerColumn) : null,
  ]).catch(() => null);
  if (!result) return <AppShell auth={appShellAuth}><main className="mx-auto max-w-3xl px-torch-16 py-torch-40"><p role="alert" className="text-sm text-weldoo-muted">Company jobs could not load. Please try again.</p><Link className="inline-flex min-h-11 items-center text-sm font-semibold text-weldoo-indigo" href={companyJobHref(requestedJobId, companyJobsReturn(params.returnTo, appShellAuth?.publicProfileHref), page)}>Retry</Link></main></AppShell>;
  const [listing, initialJob] = result;
  const initialJobId = initialJob?.id ?? null;
  const returnHref = companyJobsReturn(params.returnTo, appShellAuth?.publicProfileHref);
  const unavailable = params.job !== undefined && !initialJobId;

  if(jobFormV23Enabled())return <AppShell auth={appShellAuth}><main className="mx-auto max-w-[960px] px-torch-16 pb-24 pt-torch-24"><h1 className="mb-torch-20 text-size-auth-title font-bold">My Jobs</h1>{unavailable?<p role="alert" className="mb-torch-16 text-sm text-weldoo-muted">This job is unavailable or you do not have access to manage it.</p>:null}<JobManagementV23 actionsEnabled={jobVisibilityEnabled()} key={`${profile.id}:${initialJobId??"list"}`} company={company} jobs={listing.items} initialJob={initialJob} viewerId={profile.id} returnHref={returnHref??"/company/jobs"}/><CompanyJobsPagination page={page} hasMore={listing.hasMore} href={next=>companyJobHref(null,returnHref,next)}/></main></AppShell>;

  return (
    <AppShell auth={appShellAuth}>
      <main className="mx-auto max-w-[1128px] px-torch-16 pb-20 pt-torch-24">
        <div className="mb-torch-20 flex flex-col gap-torch-12 torch-wide:flex-row torch-wide:items-end torch-wide:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-weldoo-indigo">
              Company jobs
            </p>
            <h1 className="mt-torch-8 text-3xl font-extrabold tracking-[-0.02em] text-weldoo-ink">
              Manage job postings
            </h1>
            <p className="mt-torch-8 max-w-2xl text-sm leading-torch-1-4 text-weldoo-muted">
              Create structured job offers, publish them to the public jobs board, and close them when hiring is done.
            </p>
          </div>
          <div className="flex flex-wrap gap-torch-8">
            <Link
              className="inline-flex h-9 items-center justify-center rounded-full border border-weldoo-border-light bg-white px-torch-16 text-size-caption font-semibold text-weldoo-slate shadow-weldoo-sm transition hover:border-weldoo-indigo hover:text-weldoo-indigo"
              href="/company/applications"
            >
              Review applications
            </Link>
            <Link
              className="inline-flex h-9 items-center justify-center rounded-full border border-weldoo-border-light bg-white px-torch-16 text-size-caption font-semibold text-weldoo-slate shadow-weldoo-sm transition hover:border-weldoo-indigo hover:text-weldoo-indigo"
              href="/jobs"
            >
              View jobs board
            </Link>
          </div>
        </div>

        {returnHref ? <Link className="mb-torch-16 inline-flex min-h-11 items-center text-sm font-semibold text-weldoo-indigo" href={returnHref}>{returnHref === "/jobs" || returnHref.startsWith("/jobs?") ? "Back to jobs" : "Back to My Jobs"}</Link> : null}
        {unavailable ? <p role="alert" className="mb-torch-16 rounded-xl border border-weldoo-border-light bg-white p-torch-16 text-sm text-weldoo-muted">This job is unavailable or you do not have access to manage it. Select one of your jobs below.</p> : null}
        <CompanyJobManager salaryEnabled={jobsSalaryEnabled()} technicalEnabled={jobsTechnicalEnabled()} key={`${profile.id}:${initialJobId ?? "new"}`} initialJobId={initialJobId} initialJob={initialJob} page={page} returnHref={returnHref} viewerId={profile.id} company={company} jobs={listing.items} />
        <CompanyJobsPagination page={page} hasMore={listing.hasMore} href={next => companyJobHref(initialJobId, returnHref, next)} />
      </main>
    </AppShell>
  );
}
