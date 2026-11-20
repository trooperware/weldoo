import { jobFormV23Enabled } from "@/lib/jobs/form-v23";
import { CompanyJobsPagination } from "@/components/jobs/company-jobs-pagination";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { AppShell } from "@/components/app/app-shell";
import { CompanyApplicationsManager } from "@/components/jobs/company-applications-manager";
import { getAppShellAuth, requireCompletedOnboarding } from "@/lib/auth/session";
import { getCompanyJobApplications } from "@/lib/jobs/applications";
import { companyJobsPage, getOwnedCompanyForJobs } from "@/lib/jobs/company-management";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Job applications | Weldoo",
};

export default async function CompanyApplicationsPage({searchParams}: {searchParams: Promise<Record<string, string | string[] | undefined>>}) {
  const page = companyJobsPage((await searchParams).page);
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
    redirect("/company/edit");
  }

  const listing = await getCompanyJobApplications(supabase, company.id, page, company.ownerColumn).catch(() => null);
  if (!listing) return <AppShell auth={appShellAuth}><main className="mx-auto max-w-3xl px-torch-16 py-torch-40"><p role="alert" className="text-sm text-weldoo-muted">Applications could not load. Please try again.</p><Link className="inline-flex min-h-11 items-center text-sm font-semibold text-weldoo-indigo" href={`/company/applications${page > 1 ? `?page=${page}` : ""}`}>Retry</Link></main></AppShell>;

  return (
    <AppShell auth={appShellAuth}>
      <main className="mx-auto max-w-[960px] px-torch-16 pb-20 pt-torch-24">
        <div className="mb-torch-20 flex flex-col gap-torch-12 torch-wide:flex-row torch-wide:items-end torch-wide:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-weldoo-indigo">
              Company applications
            </p>
            <h1 className="mt-torch-8 text-3xl font-extrabold tracking-[-0.02em] text-weldoo-ink">
              Review job applications
            </h1>
            <p className="mt-torch-8 max-w-2xl text-sm leading-torch-1-4 text-weldoo-muted">
              Review submitted applications and update their hiring status.
            </p>
          </div>
          <Link
            className="inline-flex h-9 items-center justify-center rounded-full border border-weldoo-border-light bg-white px-torch-16 text-size-caption font-semibold text-weldoo-slate shadow-weldoo-sm transition hover:border-weldoo-indigo hover:text-weldoo-indigo"
            href="/company/jobs"
          >
            Manage jobs
          </Link>
        </div>

        {!listing.items.length && page > 1 ? <p className="rounded-xl border border-weldoo-border-light bg-white p-torch-20 text-sm text-weldoo-muted">No applications on this page. Try the previous page.</p> : <CompanyApplicationsManager key={`${profile.id}:${page}`} viewerId={profile.id} applications={listing.items} />}
        <CompanyJobsPagination page={page} hasMore={listing.hasMore} href={next => `/company/applications${next > 1 ? `?page=${next}` : ""}`} />
      </main>
    </AppShell>
  );
}
