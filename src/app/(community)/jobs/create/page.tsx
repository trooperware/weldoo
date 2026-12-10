import { notFound, redirect } from "next/navigation";
import { NetworkSidebar } from "@/components/network/network-sidebar";
import { JobFormV23 } from "@/components/jobs/job-form-v23";
import { getAppShellIdentity, requireCompletedOnboarding } from "@/lib/auth/session";
import { getOwnedCompanyForJobs } from "@/lib/jobs/company-management";
import { jobFormV23Enabled } from "@/lib/jobs/form-v23";
import { jobAttachmentsEnabled } from "@/lib/jobs/attachments";
import { companyJobsReturn } from "@/lib/jobs/presentation";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata = {title:"Post a job | Weldoo"};
export default async function CreateJobPage({searchParams}:{searchParams:Promise<{returnTo?:string|string[]}>}) {
  if (!jobFormV23Enabled() || !jobAttachmentsEnabled()) notFound();
  const {profile}=await requireCompletedOnboarding();
  if(profile.profile_type!=="company" && !(jobFormV23Enabled() && profile.profile_type==="training_provider"))redirect("/jobs");
  const [auth,supabase,params]=await Promise.all([getAppShellIdentity(),createSupabaseServerClient(),searchParams]);
  const company=await getOwnedCompanyForJobs(supabase,profile.id,profile.profile_type);
  if(!company)redirect("/company/edit");
  const returnHref=companyJobsReturn(params.returnTo,auth?.publicProfileHref)??`${auth?.publicProfileHref??"/company/jobs"}?tab=jobs`;
  return (
    <main className="mx-auto grid max-w-[680px] items-start gap-torch-24 px-torch-16 pb-24 pt-torch-24 torch-desktop:max-w-[1128px] torch-desktop:grid-cols-[225px_minmax(0,1fr)]">
      <div className="hidden torch-desktop:block [&>aside]:flex">
        {auth && <NetworkSidebar avatarUrl={auth.avatarUrl} displayName={auth.displayName} email={auth.email} headline={auth.headline} isAuthenticated location={auth.location} onboardingCompleted={auth.onboardingCompleted} profileType={auth.profileType} publicProfileHref={auth.publicProfileHref}/>}
      </div>
      <section className="min-w-0 max-w-[680px]">
        <h1 className="mb-torch-24 text-size-auth-title font-bold">Post a job</h1>
        <JobFormV23 company={company} viewerId={profile.id} returnHref={returnHref}/>
      </section>
    </main>
  );
}
