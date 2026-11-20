import {jobFeedAnnouncementEnabled} from "@/lib/jobs/feed-announcement";
import { jobFormV23Enabled } from "@/lib/jobs/form-v23";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireJobCompany, JobActionError, jobActionFailure } from "@/lib/jobs/access";
import { jobFormSchema } from "@/lib/validators/job";
import type { Tables } from "@/types/database";
const schema=z.strictObject({action:z.enum(['close','publish','reopen','draft']),expectedStatus:z.enum(['draft','published','closed','archived','removed']).optional()});
export async function PATCH(request:Request,{params}:{params:Promise<{jobId:string}>}) {
 try{
  const {supabase,company}=await requireJobCompany(request);const {jobId}=await params;
  if(!z.string().uuid().safeParse(jobId).success)throw new JobActionError(400,'Invalid job.');
  const parsed=schema.safeParse(await request.json().catch(()=>null));if(!parsed.success)throw new JobActionError(400,'Unsupported job status action.');
  const {data,error}=await supabase.from('jobs').select('*').eq('id',jobId).eq(company.ownerColumn ?? 'company_id',company.id).maybeSingle();
  if(error)throw new JobActionError(503,'Could not load this job. Please retry.');if(!data)throw new JobActionError(404,'Job not found or not owned by your company.');
  const row=data as Tables<'jobs'>;const {action,expectedStatus}=parsed.data;
  if(row.status==="removed")throw new JobActionError(404,"Job no longer available.");
  if(row.hidden_previous_status)throw new JobActionError(400,"Use the job editor or Show action for this hidden job.");
  if(expectedStatus&&expectedStatus!==row.status)throw new JobActionError(409,'This job changed. Reload before continuing.');
  if(action==='publish'||action==='reopen'){
   const valid=jobFormSchema.safeParse({...(jobFormV23Enabled()?{formVersion:"v23",displayCompanyName:row.display_company_name??company.name,location:row.location,skillRequirements:row.skill_requirements,jobProducts:row.job_products}:{}),professionalRoles:row.professional_roles,welderTypes:row.welder_types,weldingPositions:row.welding_positions,inspectionMethods:row.inspection_methods,salaryPeriod:row.salary_period,title:row.title,description:row.description,status:'published',applicationMode:row.application_mode,externalApplyUrl:row.external_apply_url,applicationDeadline:row.application_deadline,salaryMin:row.salary_min,salaryMax:row.salary_max,salaryCurrency:row.salary_currency,salaryVisible:row.salary_visible?'true':'false',weldingProcesses:row.welding_processes,materials:row.materials,requiredCertifications:row.required_certifications,skills:row.skills,tools:row.tools,benefits:row.benefits});
   if(!valid.success)throw new JobActionError(400,"Edit and correct this job before publishing.");
  }
  const now=new Date().toISOString();const update=action==='close'?{status:'closed',closed_at:row.closed_at??now}:action==='draft'?{status:'draft',closed_at:null,published_at:null}:{status:'published',closed_at:null,published_at:row.published_at??now};
  const {data:updated,error:writeError}=await supabase.from('jobs').update({...update,...(jobFeedAnnouncementEnabled() && (action==="publish"||action==="reopen") ? {announce_to_feed:true} : {})} as never).eq('id',jobId).eq(company.ownerColumn ?? 'company_id',company.id).eq('status',row.status).select('id').maybeSingle();
  if(writeError)throw new JobActionError(503,'Could not update this job. Please retry.');if(!updated)throw new JobActionError(409,'This job changed. Reload before continuing.');
  return NextResponse.json({status:'success',message:action==='close'?'Job closed.':action==='draft'?'Job moved to draft.':'Job published.'});
 }catch(error){return jobActionFailure(error);}
}
