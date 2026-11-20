import {NextResponse} from 'next/server';
import {academyCatalogEnabled} from '@/lib/academy/catalog';
import {requireCourseManagement} from '@/lib/academy/course-management-access';
import {AcademyActionError,academyActionFailure} from '@/lib/academy/action-access';
import {courseSaveSchema,courseSavePayload} from '@/lib/academy/course-authoring';
export async function POST(request:Request){try{
 if(!academyCatalogEnabled())throw new AcademyActionError(404,'Not available.');
 const {supabase,profileType,organisation}=await requireCourseManagement(request);
 const body=await request.text();if(body.length>2400000)throw new AcademyActionError(400,'Course content is too large.');
 let input;try{input=courseSaveSchema.parse(JSON.parse(body));}catch{throw new AcademyActionError(400,'Review the course fields, dates, agenda and speakers.');}
 let payload;try{payload=courseSavePayload(input,process.env.NODE_ENV==='development');}catch(e){throw new AcademyActionError(400,e instanceof Error?e.message:'Invalid course.');}
 const {data,error}=await supabase.rpc('save_academy_course' as never,{course_uuid:input.id,metadata:{...payload.metadata,training_provider_id:profileType==='training_provider'?organisation.id:null,company_id:profileType==='company'?organisation.id:null},material:payload.chapters,authoring:payload.authoring,expected_updated_at:input.updatedAt} as never);
 if(error)throw new AcademyActionError(error.code==='40001'?409:error.code==='42501'?403:error.code==='23514'||error.code==='22023'?400:503,error.code==='40001'?'This course has changed. Reload before saving.':error.code==='23514'?'Review course fields and uploaded images.':'Could not save the course. Please try again.');
 return NextResponse.json(data,{headers:{'Cache-Control':'private, no-store'}});
}catch(error){return academyActionFailure(error);}}
