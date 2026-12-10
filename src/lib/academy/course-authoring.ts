import {retainPrecision} from '@/lib/time/local';
import {agendaSlotSchema} from "@/lib/events/program";
import {z} from 'zod';
import {curriculumSchema,lessonBlockSchema,lessonSchema} from './curriculum';
import {sanitizeCurriculum} from './lesson-content';
import {eventAgendaDaysSchema,eventSpeakersSchema} from '@/lib/events/program';
import {COURSE_FORM_LANGUAGES} from './course-form';
const str=(max:number)=>z.string().trim().max(max);
const draftQuiz=z.object({type:z.literal('quiz'),questions:z.array(z.object({q:str(2000),opts:z.array(str(1000)).min(2).max(8),correct:z.number().int().min(0).max(7)}).refine(q=>q.correct<q.opts.length)).max(50)});
const draftBlock=z.union([draftQuiz,lessonBlockSchema]);
export const draftCurriculumSchema=z.array(z.object({id:z.string().regex(/^[a-zA-Z0-9_-]{1,80}$/),title:str(240),lessons:z.array(lessonSchema.extend({title:str(240),blocks:z.array(draftBlock).max(100)})).max(100)})).max(100);
const roles=['welder','welding_specialist','welding_instructor','welding_inspector','welding_technician','welding_engineer','service_technician','human_resources','sales_person','others'] as const;
export const courseDraftSchema=z.object({title:str(180),description:str(10000),coverPath:str(100).refine(v=>!v||/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.webp$/.test(v)),roles:z.array(z.enum(roles)).max(10),level:z.enum(['basic','intermediate','advanced']),language:str(8).refine(v=>!v||COURSE_FORM_LANGUAGES.some(l=>l[0]===v)),duration:str(80),instructor:str(180),price:str(80),startDate:str(10),endDate:str(10),startTime:str(5),endTime:str(5),capacity:str(10),location:str(180),address:str(240),city:str(120),country:str(2),registrationUrl:str(2048),expectations:z.array(str(300)).max(12),agendaDays:z.array(z.object({startUtc:z.string().datetime().optional(),endUtc:z.string().datetime().optional(),slots:z.array(agendaSlotSchema).min(1).optional(),title:str(180),timeRange:str(80),startTime:str(5).optional(),endTime:str(5).optional(),description:str(2000).optional()})).max(14),speakers:z.array(z.object({name:str(120),role:str(180),photoPath:str(100).optional()})).max(24)});
export const courseSaveSchema=z.object({timeBasis:z.literal('utc').optional(),originalTimes:z.object({startsAt:z.string().datetime({offset:true}).nullable().optional(),endsAt:z.string().datetime({offset:true}).nullable().optional()}).optional(),id:z.string().uuid(),updatedAt:z.string().datetime({offset:true}).nullable(),type:z.enum(['online_course','webinar','in_person_course']),status:z.enum(['draft','published']),form:courseDraftSchema,chapters:draftCurriculumSchema}).strict();
export function courseSavePayload(input:z.infer<typeof courseSaveSchema>,allowLocal=false){
 const f=input.form,published=input.status==='published',online=input.type==='online_course',physical=input.type==='in_person_course';
 if(published&&(!f.title||!f.description))throw new Error('Enter a course title and description.');
 function timestamp(date:string,time:string){if(!date)return null;if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))throw new Error('Enter valid dates and times.');const value=new Date(`${date}T${time}:00Z`);if(!Number.isFinite(value.getTime())||value.toISOString().slice(0,10)!==date)throw new Error('Enter valid dates.');return value.toISOString();}
 const endDate=physical?f.endDate:input.timeBasis==='utc'?(f.endDate||f.startDate):f.startDate;
 const starts=online?null:retainPrecision(timestamp(f.startDate,f.startTime),input.originalTimes?.startsAt);
 const ends=online?null:retainPrecision(timestamp(endDate,f.endTime),input.originalTimes?.endsAt);
 if(published&&!online&&(!starts||!ends))throw new Error('Enter the course dates and times.');
 if(starts&&ends&&ends<=starts)throw new Error('The course end must be after its start.');
 const capacity=physical&&f.capacity?Number(f.capacity):null;
 if(capacity!==null&&(!/^\d+$/.test(f.capacity)||!Number.isSafeInteger(capacity)||capacity<1||capacity>2147483647))throw new Error('Enter a positive whole-number capacity.');
 if(physical&&f.registrationUrl){let url;try{url=new URL(f.registrationUrl);}catch{throw new Error('Enter a valid registration URL.');}if(!['https:','http:'].includes(url.protocol)||url.username||url.password)throw new Error('Enter a valid registration URL.');}
 if(published&&online&&!curriculumSchema.safeParse(input.chapters).success)throw new Error('Complete chapter and lesson titles, questions and options before publishing.');
 if(published&&physical&&(!eventAgendaDaysSchema.safeParse(f.agendaDays).success||!eventSpeakersSchema.safeParse(f.speakers).success))throw new Error('Complete agenda day titles and speaker names, or remove empty entries.');
 const agendaDays=f.agendaDays.filter(d=>eventAgendaDaysSchema.safeParse([d]).success),speakers=f.speakers.filter(s=>eventSpeakersSchema.safeParse([s]).success);
 const chapters=online?sanitizeCurriculum(input.chapters,allowLocal):[];
 return {metadata:{type:input.type,status:input.status,title:f.title||'Untitled course',description:f.description,level:f.level,cover_path:f.coverPath||null,course_roles:[...new Set(f.roles)],course_language:f.language||null,course_instructor:f.instructor||null,duration_text:online?f.duration||null:null,price_text:f.price||null,starts_at:starts,ends_at:ends,capacity,location:physical?f.location||null:'Online',event_address:physical?f.address||null:null,event_city:physical?f.city||null:null,event_country:physical?f.country||null:null,external_registration_url:physical?f.registrationUrl||null:null,expectations:physical?[...new Set(f.expectations.filter(Boolean))]:[],agenda_days:physical?agendaDays:[],speakers:physical?speakers:[]},chapters,authoring:{type:input.type,form:f,chapters}};
}
