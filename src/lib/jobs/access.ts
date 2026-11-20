import { jobFormV23Enabled } from "@/lib/jobs/form-v23";
import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getOwnedCompanyForJobs } from "@/lib/jobs/company-management";
import type { Tables } from "@/types/database";

export class JobActionError extends Error { constructor(public readonly status:number,message:string){super(message);} }
export function jobActionFailure(error:unknown){return NextResponse.json({status:"error",message:error instanceof JobActionError?error.message:"Could not update this job. Please try again."},{status:error instanceof JobActionError?error.status:503});}
export async function requireJobMember(request:Request,role?:"professional"|"company") {
 const supabase=await createSupabaseServerClient();const {data:{user},error}=await supabase.auth.getUser();
 if(error||!user)throw new JobActionError(401,"Sign in to continue.");
 const viewer=request.headers.get("X-Weldoo-Viewer");if(viewer&&viewer!==user.id)throw new JobActionError(409,"Your session has changed. Reload before continuing.");
 const {data,error:readError}=await supabase.from("profiles").select("id,profile_type,status,onboarding_completed").eq("id",user.id).maybeSingle();
 if(readError)throw new JobActionError(503,"Could not verify your account. Please try again.");
 const profile=data as Pick<Tables<"profiles">,"id"|"profile_type"|"status"|"onboarding_completed">|null;
 if(!profile||profile.status!=="active"||!profile.onboarding_completed||!['professional','company','training_provider'].includes(profile.profile_type)||(role&&profile.profile_type!==role))throw new JobActionError(403,role==="professional"?"An active, completed professional profile is required to apply.":"An active, completed member profile is required.");
 return {supabase,user,profile};
}
export async function requireJobCompany(request:Request){
 const session=await requireJobMember(request);
 if(session.profile.profile_type!=="company" && !(jobFormV23Enabled() && session.profile.profile_type==="training_provider"))throw new JobActionError(403,"An organisation profile is required to manage jobs.");
 const company=await getOwnedCompanyForJobs(session.supabase,session.user.id,session.profile.profile_type);
 if(!company)throw new JobActionError(403,"Complete your organisation profile before managing jobs.");
 return {...session,company};
}
