import {NextResponse} from 'next/server';
import {z} from 'zod';
import {requireJobCompany,JobActionError,jobActionFailure} from '@/lib/jobs/access';
import {APPLICANT_STAGES,jobApplicantsEnabled} from '@/lib/jobs/applicant-reviews';
const schema=z.strictObject({expectedUpdatedAt:z.iso.datetime({offset:true}).nullable(),stage:z.enum(APPLICANT_STAGES).optional(),note:z.string().max(5000).optional()}).refine(body=>body.stage!==undefined||body.note!==undefined);
export async function PATCH(request:Request,{params}:{params:Promise<{applicationId:string}>}){
 try{
 if(!jobApplicantsEnabled())throw new JobActionError(404,'Not found.');
 const {supabase}=await requireJobCompany(request);const {applicationId}=await params;
 const parsed=schema.safeParse(await request.json().catch(()=>null));if(!z.string().uuid().safeParse(applicationId).success||!parsed.success)throw new JobActionError(400,'Invalid applicant update.');
 const {data,error}=await supabase.rpc('update_job_applicant_review' as never,{target_application_id:applicationId,expected_updated_at:parsed.data.expectedUpdatedAt,target_stage:parsed.data.stage??null,target_note:parsed.data.note??null} as never);
 if(error)throw new JobActionError(error.code==='42501'?404:error.code==='40001'?409:503,error.code==='40001'?'This applicant changed. Select a stage to reload before saving.':'Could not update applicant.');
 return NextResponse.json({status:'success',review:data},{headers:{'Cache-Control':'private, no-store'}});
 }catch(error){return jobActionFailure(error);}
}
