import {NextResponse} from "next/server";
import {z} from "zod";
import {requireJobCompany,JobActionError,jobActionFailure} from "@/lib/jobs/access";
import {jobVisibilityEnabled} from "@/lib/jobs/visibility";
export async function POST(request:Request,{params}:{params:Promise<{jobId:string}>}){
 try{
 if(!jobVisibilityEnabled())throw new JobActionError(404,"Not found.");
 const {supabase,company}=await requireJobCompany(request);const {jobId}=await params;
 const parsed=z.strictObject({action:z.enum(["hide","show","delete"]),expectedStatus:z.string(),expectedHidden:z.boolean()}).safeParse(await request.json().catch(()=>null));
 if(!z.string().uuid().safeParse(jobId).success||!parsed.success)throw new JobActionError(400,"Invalid job action.");
 const ownerColumn=company.ownerColumn??"company_id";
 const {data,error}=await supabase.from("jobs").select("id,status,hidden_previous_status").eq("id",jobId).eq(ownerColumn,company.id).maybeSingle();
 if(error)throw new JobActionError(503,"Could not load this job.");
 const row=data as {id:string;status:string;hidden_previous_status:string|null}|null;
 if(!row||row.status==="removed")throw new JobActionError(404,"Job no longer available.");
 const {action,expectedStatus,expectedHidden}=parsed.data;
 if(row.status!==expectedStatus||Boolean(row.hidden_previous_status)!==expectedHidden)throw new JobActionError(409,"This job changed. Reload before continuing.");
 if(action==="hide"&&row.status!=="published")throw new JobActionError(400,"Only published jobs can be hidden.");
 if(action==="show"&&!row.hidden_previous_status)throw new JobActionError(409,"This job is already visible.");
 const update=action==="delete"?{status:"removed",hidden_previous_status:null}:action==="hide"?{status:"archived",hidden_previous_status:row.status}:{status:row.hidden_previous_status!,hidden_previous_status:null};
 let write=supabase.from("jobs").update(update as never).eq("id",jobId).eq(ownerColumn,company.id).eq("status",row.status);
 if(row.hidden_previous_status)write=write.eq("hidden_previous_status",row.hidden_previous_status);
 const {data:written,error:writeError}=await write.select("id").maybeSingle();
 if(writeError)throw new JobActionError(503,"Could not update this job.");if(!written)throw new JobActionError(409,"This job changed. Reload before continuing.");
 return NextResponse.json({status:"success",jobId,action});
 }catch(error){return jobActionFailure(error);}
}
