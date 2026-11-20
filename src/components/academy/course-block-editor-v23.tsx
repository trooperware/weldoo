'use client';
import {CourseQuizEditorV23} from './course-quiz-editor-v23';
import {CourseImageEditorV23} from './course-image-editor-v23';
import {lessonVideoUrl} from '@/lib/academy/lesson-media';
import {courseInputClass} from './course-fields-v23';
import type {LessonBlock} from '@/lib/academy/curriculum';
import {CourseTextEditorV23} from './course-text-editor-v23';
export function CourseBlockEditorV23({block,onChange,label,viewerId,onBusy,disabled}:{block:LessonBlock;onChange:(value:LessonBlock)=>void;label:string;viewerId:string;onBusy:(busy:boolean)=>void;disabled?:boolean}){
 if(block.type==='quiz')return <CourseQuizEditorV23 label={label} questions={block.questions} onChange={questions=>onChange({...block,questions})}/>;
 if(block.type==='text')return <CourseTextEditorV23 disabled={disabled} label={`${label} text`} value={block.text} onChange={text=>onChange({...block,text})}/>;
 if(block.type==='video'||block.type==='video_text'){
 const source=lessonVideoUrl(block.url,process.env.NODE_ENV==='development');
 return <div className="space-y-torch-12"><input aria-label={`${label} video URL`} type="url" maxLength={2048} value={block.url} onChange={e=>onChange({...block,url:e.target.value})} placeholder={block.type==='video'?'Paste YouTube or Vimeo URL…':'Video URL…'} className={courseInputClass}/>{block.url&&!source?<p role="alert" className="text-xs text-red-600">Enter a valid HTTPS video URL.</p>:null}{block.type==='video'?<div className="aspect-video overflow-hidden rounded-lg bg-[var(--torch-ink)]">{source?/\.(mp4|webm|ogg)(?:[?#]|$)/i.test(source)?<video src={source} controls preload="metadata" className="h-full w-full"/>:<iframe src={source} title={`${label} video preview`} allowFullScreen allow="fullscreen; encrypted-media; picture-in-picture" sandbox="allow-scripts allow-same-origin allow-presentation" referrerPolicy="no-referrer" className="h-full w-full border-0"/>:<div className="flex h-full items-center justify-center text-sm text-weldoo-muted">Video preview</div>}</div>:<textarea aria-label={`${label} video text`} maxLength={100000} placeholder="Add text below the video…" value={block.text} onChange={e=>onChange({...block,text:e.target.value})} className={`${courseInputClass} min-h-24`}/>}</div>;
 }
 if(block.type==='image'||block.type==='img_left'||block.type==='img_right'){
 const image=<CourseImageEditorV23 label={label} value={block.img} onChange={img=>onChange({...block,img})} viewerId={viewerId} onBusy={onBusy}/>;
 if(block.type==='image')return image;
 const text=<textarea aria-label={`${label} image text`} value={block.text} onChange={e=>onChange({...block,text:e.target.value})} maxLength={100000} placeholder="Write your text…" className={`${courseInputClass} min-h-32`}/>;
 return <div className="grid items-start gap-torch-16 torch-wide:grid-cols-2">{block.type==='img_left'?<>{image}{text}</>:<>{text}{image}</>}</div>;
 }
 return null;
}
