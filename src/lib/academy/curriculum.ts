import {z} from 'zod';
const identifier=z.string().regex(/^[a-zA-Z0-9_-]{1,80}$/);
const text=z.string().max(100000).default(''),url=z.string().max(2048).default('');
export const lessonBlockSchema=z.discriminatedUnion('type',[
 z.object({type:z.literal('text'),text}),z.object({type:z.literal('video'),url}),z.object({type:z.literal('video_text'),url,text}),
 z.object({type:z.literal('image'),img:url,alt:z.string().max(240).default('')}),
 z.object({type:z.literal('img_left'),img:url,text,alt:z.string().max(240).default('')}),z.object({type:z.literal('img_right'),img:url,text,alt:z.string().max(240).default('')}),
 z.object({type:z.literal('quiz'),questions:z.array(z.object({q:z.string().min(1).max(2000),opts:z.array(z.string().min(1).max(1000)).min(2).max(8),correct:z.number().int().min(0).max(7)}).refine(q=>q.correct<q.opts.length)).max(50)})
]);
export type LessonBlock=z.infer<typeof lessonBlockSchema>;
export const lessonSchema=z.object({id:identifier,title:z.string().trim().min(1).max(240),type:z.enum(['reading','video','quiz','mixed']).default('reading'),duration:z.string().max(80).default(''),blocks:z.array(lessonBlockSchema).max(100).default([])});
export const curriculumSchema=z.array(z.object({id:identifier,title:z.string().trim().min(1).max(240),lessons:z.array(lessonSchema).max(100)})).max(100).superRefine((chapters,context)=>{const ids=new Set<string>();for(const chapter of chapters){for(const id of [chapter.id,...chapter.lessons.map(l=>l.id)]){if(ids.has(id))context.addIssue({code:'custom',message:'Chapter and lesson identifiers must be unique'});ids.add(id);}}});
export type CourseChapter=z.infer<typeof curriculumSchema>[number];
export type CourseLesson=z.infer<typeof lessonSchema>;
