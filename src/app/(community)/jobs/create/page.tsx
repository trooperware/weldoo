import { notFound, redirect } from "next/navigation";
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
  return <><main className="mx-auto max-w-[960px] px-torch-16 pb-24 pt-torch-24"><h1 className="mb-torch-24 text-size-auth-title font-bold">Post a job</h1><div className="max-w-[680px]"><JobFormV23 company={company} viewerId={profile.id} returnHref={returnHref}/></div></main></>;
}
