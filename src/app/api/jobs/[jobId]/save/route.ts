import {premiumResponse} from "@/lib/plans/freemium";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireJobMember, JobActionError, jobActionFailure } from "@/lib/jobs/access";
type Context={params:Promise<{jobId:string}>};
async function access(request:Request,context:Context){const session=await requireJobMember(request);const {jobId}=await context.params;if(!z.string().uuid().safeParse(jobId).success)throw new JobActionError(400,'Invalid job.');return {...session,jobId};}
export async function POST(request:Request,context:Context){
  const denied=await premiumResponse(); if(denied)return denied;try{
 const {supabase,user,jobId}=await access(request,context);const {data,error:readError}=await supabase.from('jobs').select('id').eq('id',jobId).eq('status','published').maybeSingle();
 if(readError)throw new JobActionError(503,'Could not verify this job. Please retry.');if(!data)throw new JobActionError(404,'This job is no longer available.');
 const {error}=await supabase.from('saved_items').insert([{item_type:'job',job_id:jobId,profile_id:user.id}] as never[]);
 if(error&&error.code!=='23505')throw new JobActionError(503,'Could not save this job. Please retry.');return NextResponse.json({status:'success',message:'Job saved.'});
}catch(error){return jobActionFailure(error);}}
export async function DELETE(request:Request,context:Context){
  const denied=await premiumResponse(); if(denied)return denied;try{
 const {supabase,user,jobId}=await access(request,context);const {error}=await supabase.from('saved_items').delete().eq('profile_id',user.id).eq('item_type','job').eq('job_id',jobId);
 if(error)throw new JobActionError(503,'Could not remove this saved job. Please retry.');return NextResponse.json({status:'success',message:'Saved job removed.'});
}catch(error){return jobActionFailure(error);}}
