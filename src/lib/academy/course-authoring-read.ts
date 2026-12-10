import {emptyCourseDraft,type CourseDraft,type CourseFormType} from './course-form';
import {courseDraftSchema,draftCurriculumSchema} from './course-authoring';
import {sanitizeCurriculum} from './lesson-content';
import type {CourseChapter} from './curriculum';
export type CourseEditData={startsAt?:string|null;endsAt?:string|null;id:string;updatedAt:string;type:CourseFormType;form:CourseDraft;chapters:CourseChapter[]};
export function readCourseEdit(row:Record<string,unknown>,authoring:unknown,material:unknown,name:string):CourseEditData{
 const type=row.type as CourseFormType;
 const stored=authoring as {form?:unknown;chapters?:unknown}|null;
 const parsed=courseDraftSchema.safeParse(stored?.form);
 const date=(v:unknown)=>typeof v==='string'?v.slice(0,10):'';
 const time=(v:unknown)=>typeof v==='string'?v.slice(11,16):'';
 const text=(v:unknown)=>typeof v==='string'?v:'';
 const form=parsed.success?parsed.data:{...emptyCourseDraft(name,type),title:text(row.title),description:text(row.description),coverPath:text(row.cover_path),level:text(row.level)||'intermediate',language:text(row.course_language),roles:Array.isArray(row.course_roles)?row.course_roles:[],duration:text(row.duration_text),instructor:text(row.course_instructor)||(Array.isArray(row.speakers)?text(row.speakers[0]?.name):'')||name,price:text(row.price_text),startDate:date(row.starts_at),endDate:date(row.ends_at),startTime:time(row.starts_at)||'09:00',endTime:time(row.ends_at)||'17:00',capacity:row.capacity?String(row.capacity):'',location:row.location==='Online'?'':text(row.location),address:text(row.event_address),city:text(row.event_city),country:text(row.event_country),registrationUrl:text(row.external_registration_url),expectations:Array.isArray(row.expectations)?row.expectations:[],agendaDays:Array.isArray(row.agenda_days)?row.agenda_days:[],speakers:Array.isArray(row.speakers)?row.speakers:[]};
 const chapters=draftCurriculumSchema.safeParse(stored?.chapters??material??[]);
 if(!chapters.success)throw new Error('Course content could not be loaded safely.');
 return {...(typeof row.starts_at==='string'?{startsAt:row.starts_at}:{}),...(typeof row.ends_at==='string'?{endsAt:row.ends_at}:{}),id:String(row.id),updatedAt:String(row.updated_at),type,form:form as CourseDraft,chapters:sanitizeCurriculum(chapters.data,process.env.NODE_ENV==='development')};
}
