import {NextResponse} from 'next/server';
import {academyCatalogEnabled} from '@/lib/academy/catalog';
import {curriculumSchema} from '@/lib/academy/curriculum';
import {sanitizeCurriculum} from '@/lib/academy/lesson-content';
import {requireCourseManagement} from '@/lib/academy/course-management-access';
import {AcademyActionError,academyActionFailure} from '@/lib/academy/action-access';
export async function POST(request:Request){try{
 if(!academyCatalogEnabled())throw new AcademyActionError(404,'Not available.');
 await requireCourseManagement(request);
 const body=await request.text();if(body.length>2000000)throw new AcademyActionError(400,'Course content is too large.');
 let parsed;try{parsed=curriculumSchema.safeParse(JSON.parse(body));}catch{throw new AcademyActionError(400,'Invalid course content.');}
 if(!parsed.success)throw new AcademyActionError(400,'Complete chapter and lesson titles, questions and options before previewing.');
 return NextResponse.json({chapters:sanitizeCurriculum(parsed.data,process.env.NODE_ENV==='development')},{headers:{'Cache-Control':'private, no-store'}});
}catch(error){return academyActionFailure(error);}}
