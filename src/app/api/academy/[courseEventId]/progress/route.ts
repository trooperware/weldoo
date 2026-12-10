import {premiumResponse} from "@/lib/plans/freemium";
import {NextResponse} from 'next/server';
import {z} from 'zod';
import {academyCatalogEnabled} from '@/lib/academy/catalog';
import {academyActionFailure,AcademyActionError,requireAcademyAction} from '@/lib/academy/action-access';
const schema=z.object({lessonId:z.string().regex(/^[a-zA-Z0-9_-]{1,80}$/),completed:z.boolean(),quizAnswers:z.record(z.string().regex(/^\d{1,2}$/),z.array(z.number().int().min(0).max(7)).max(50)).default({})}).strict();
export async function POST(request:Request,{params}:{params:Promise<{courseEventId:string}>}){
  const denied=await premiumResponse(); if(denied)return denied;try{
 if(!academyCatalogEnabled())throw new AcademyActionError(404,'Not available.');
 const {courseEventId}=await params,{supabase}=await requireAcademyAction(request,courseEventId,true);
 const body=await request.text();if(body.length>100000)throw new AcademyActionError(400,'Invalid progress.');
 let input;try{input=schema.parse(JSON.parse(body));}catch{throw new AcademyActionError(400,'Invalid progress.');}
 const {data,error}=await supabase.rpc('set_course_lesson_progress' as never,{course_uuid:courseEventId,lesson_key:input.lessonId,is_complete:input.completed,quiz_answers:input.quizAnswers} as never);
 if(error)throw new AcademyActionError(error.code==='22023'?400:error.code==='42501'?403:503,error.code==='22023'?'Complete all quiz questions correctly before marking this lesson.':'Could not save your progress. Please try again.');
 return NextResponse.json({completedLessonIds:data},{headers:{'Cache-Control':'private, no-store'}});
}catch(error){return academyActionFailure(error);}}
