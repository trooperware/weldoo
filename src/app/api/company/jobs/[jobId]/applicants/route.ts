import {NextResponse} from 'next/server';
import {z} from 'zod';
import {requireJobCompany,JobActionError,jobActionFailure} from '@/lib/jobs/access';
import {APPLICANT_STAGES,applicantPageSchema,jobApplicantsEnabled} from '@/lib/jobs/applicant-reviews';
export async function GET(request:Request,{params}:{params:Promise<{jobId:string}>}){
 try{
 if(!jobApplicantsEnabled())throw new JobActionError(404,'Not found.');
 const {supabase}=await requireJobCompany(request);const {jobId}=await params;const query=new URL(request.url).searchParams;
 const parsed=z.object({jobId:z.string().uuid(),stage:z.enum(APPLICANT_STAGES),page:z.coerce.number().int().min(1).max(10000)}).safeParse({jobId,stage:query.get('stage')??'applied',page:query.get('page')??'1'});
 if(!parsed.success)throw new JobActionError(400,'Invalid applicants request.');
 const {data,error}=await supabase.rpc('job_applicants_page' as never,{target_job_id:jobId,target_stage:parsed.data.stage,page_number:parsed.data.page} as never);
 if(error)throw new JobActionError(error.code==='42501'?404:503,'Could not load applicants.');
 return NextResponse.json(applicantPageSchema.parse(data),{headers:{'Cache-Control':'private, no-store'}});
 }catch(error){return jobActionFailure(error);}
}
