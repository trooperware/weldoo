import {NextResponse} from 'next/server';
import {z} from 'zod';
import {requireCourseManagement} from '@/lib/academy/course-management-access';
import {AcademyActionError,academyActionFailure} from '@/lib/academy/action-access';
import {eventVisibilityEnabled} from '@/lib/events/visibility';
export async function POST(request:Request,{params}:{params:Promise<{courseEventId:string}>}){
 try{
  const {supabase,organisation:provider,ownerColumn}=await requireCourseManagement(request);const {courseEventId}=await params;
  if(!z.string().uuid().safeParse(courseEventId).success)throw new AcademyActionError(400,'Invalid event.');
  const parsed=z.strictObject({action:z.enum(['hide','show','delete'])}).safeParse(await request.json().catch(()=>null));
  if(!parsed.success)throw new AcademyActionError(400,'Unsupported event action.');
  if(parsed.data.action==='delete'){
   const {data,error}=await supabase.from('course_events').delete().eq('id',courseEventId).eq(ownerColumn,provider.id).eq('type','sector_event').select('id').maybeSingle();
   if(error)throw new AcademyActionError(503,'Could not delete this event. Please retry.');
   if(!data)throw new AcademyActionError(404,'Event not found or already deleted.');
   return NextResponse.json({status:'success',eventId:courseEventId,deleted:true});
  }
  if(!eventVisibilityEnabled())throw new AcademyActionError(503,'Event visibility is not available yet.');
  const {data,error}=await supabase.rpc('set_event_visibility' as never,{event_uuid:courseEventId,make_hidden:parsed.data.action==='hide'} as never);
  if(error)throw new AcademyActionError(error.code==='42501'?404:503,'Could not change event visibility. Please retry.');
  return NextResponse.json({status:'success',...(data as {eventId:string;hidden:boolean})});
 }catch(error){return academyActionFailure(error);}
}
