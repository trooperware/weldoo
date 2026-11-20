import {NextResponse} from 'next/server';
import {z} from 'zod';
import {academyCatalogEnabled} from '@/lib/academy/catalog';
import {requireCourseManagement} from '@/lib/academy/course-management-access';
import {AcademyActionError,academyActionFailure} from '@/lib/academy/action-access';
import {readCourseEdit} from '@/lib/academy/course-authoring-read';
export async function GET(request:Request,{params}:{params:Promise<{courseId:string}>}){try{
 if(!academyCatalogEnabled())throw new AcademyActionError(404,'Not available.');
 const {courseId}=await params;if(!z.string().uuid().safeParse(courseId).success)throw new AcademyActionError(404,'Course not found.');
 const {supabase,profileType,organisation}=await requireCourseManagement(request);
 const {data,error}=await supabase.from('course_events').select('*').eq('id',courseId).eq(profileType==='company'?'company_id':'training_provider_id',organisation.id).in('type',['online_course','webinar','in_person_course']).maybeSingle();
 if(error)throw new AcademyActionError(503,'Could not load your course.');if(!data)throw new AcademyActionError(404,'Course not found.');
 const [draft,material]=await Promise.all([supabase.from('course_authoring_drafts' as never).select('payload').eq('course_id',courseId).maybeSingle(),supabase.from('course_curricula' as never).select('chapters').eq('course_id',courseId).maybeSingle()]);
 if(draft.error||material.error)throw new AcademyActionError(503,'Could not load the full course. Please try again.');
 const result=readCourseEdit(data,(draft.data as {payload:unknown}|null)?.payload,(material.data as {chapters:unknown}|null)?.chapters,organisation.name);
 return NextResponse.json(result,{headers:{'Cache-Control':'private, no-store'}});
}catch(error){return academyActionFailure(error);}}
