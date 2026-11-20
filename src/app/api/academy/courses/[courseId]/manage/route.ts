import {NextResponse} from 'next/server';
import {z} from 'zod';
import {academyCatalogEnabled} from '@/lib/academy/catalog';
import {requireCourseManagement} from '@/lib/academy/course-management-access';
import {AcademyActionError,academyActionFailure} from '@/lib/academy/action-access';
export async function POST(request:Request,{params}:{params:Promise<{courseId:string}>}){try{
 if(!academyCatalogEnabled())throw new AcademyActionError(404,'Not available.');
 const {courseId}=await params;if(!z.string().uuid().safeParse(courseId).success)throw new AcademyActionError(404,'Course not found.');
 const {supabase,profileType,organisation}=await requireCourseManagement(request);
 const body=await request.text();if(body.length>1000)throw new AcademyActionError(400,'Invalid action.');
 let action;try{action=z.object({action:z.enum(['hide','show','delete'])}).strict().parse(JSON.parse(body)).action;}catch{throw new AcademyActionError(400,'Invalid action.');}
 if(action==='delete'){
 const {data,error}=await supabase.from('course_events').delete().eq('id',courseId).eq(profileType==='company'?'company_id':'training_provider_id',organisation.id).neq('type','sector_event').select('id');
 if(error)throw new AcademyActionError(503,'Could not delete the course. Please try again.');if(!data?.length)throw new AcademyActionError(404,'Course not found.');
 return NextResponse.json({courseId,deleted:true,status:'success'},{headers:{'Cache-Control':'private, no-store'}});
 }
 const {data,error}=await supabase.rpc('set_course_visibility' as never,{course_uuid:courseId,make_hidden:action==='hide'} as never);
 if(error)throw new AcademyActionError(error.code==='42501'?404:503,'Could not update course visibility.');
 return NextResponse.json({...data as object,status:'success'},{headers:{'Cache-Control':'private, no-store'}});
}catch(error){return academyActionFailure(error);}}
