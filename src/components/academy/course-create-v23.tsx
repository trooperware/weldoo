'use client';
import {courseFormToLocal,courseFormToUtc} from '@/lib/time/schedule-fields';
import {useViewerZone} from '@/components/app/viewer-zone';
import {CourseDocumentField} from './course-document-field';
import type {ImportedDocument} from '@/lib/academy/document-import';
import {CoursePlayerV23} from './course-player-v23';
import {CourseBuilderV23} from './course-builder-v23';
import type {CourseChapter} from '@/lib/academy/curriculum';
import {FeedDialog} from '@/components/feed/feed-dialog';
import {Button} from '@/components/ui/button';
import {FormErrorSummary} from '@/components/ui/form-error-summary';
import {useRouter} from 'next/navigation';
import type {CourseEditData} from '@/lib/academy/course-authoring-read';
import {useCallback,useEffect,useState} from 'react';
import {CourseFieldsV23} from './course-fields-v23';
import {emptyCourseDraft,type CourseDraft,type CourseFormType} from '@/lib/academy/course-form';
const types = [
  {value:'online_course', label:'Online training', icon:<><circle cx="12" cy="12" r="10"/><polygon points="10 8 16 12 10 16 10 8"/></>},
  {value:'webinar', label:'Webinar', icon:<><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/></>},
  {value:'in_person_course', label:'In person', icon:<><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></>},
] as const;
export const courseInputClass='mt-torch-8 min-h-11 w-full rounded-lg border border-weldoo-border bg-white px-torch-12 py-torch-8 text-sm outline-none focus:border-weldoo-indigo';
function CourseCreateEditor({organisationName,returnHref,viewerId,initial,onSaved,onCancel,onBusy}:{organisationName:string;returnHref:string;viewerId:string;initial?:CourseEditData;onSaved?:()=>void;onCancel?:()=>void;onBusy?:(busy:boolean)=>void}){
 const zone=useViewerZone();
 const router=useRouter();
 const [dirty,setDirty]=useState(false),[cancelOpen,setCancelOpen]=useState(false),[fieldErrors,setFieldErrors]=useState<Partial<Record<keyof CourseDraft,string>>>({});
 useEffect(()=>{if(!dirty)return;const warn=(event:BeforeUnloadEvent)=>event.preventDefault();window.addEventListener('beforeunload',warn);return()=>window.removeEventListener('beforeunload',warn);},[dirty]);
 const leave=()=>onCancel?onCancel():router.push(returnHref);

 const [identities,setIdentities]=useState<Record<CourseFormType,{id:string;updatedAt:string|null}>>(()=>Object.fromEntries(types.map(t=>[t.value,{id:initial?.id??crypto.randomUUID(),updatedAt:initial?.updatedAt??null}])) as Record<CourseFormType,{id:string;updatedAt:string|null}>),[saving,setSaving]=useState(false),[notice,setNotice]=useState('');
 const [type,setType]=useState<CourseFormType>(initial?.type??'online_course'),[values,setValues]=useState<Record<CourseFormType,CourseDraft>>(()=>({online_course:emptyCourseDraft(organisationName,'online_course'),webinar:emptyCourseDraft(organisationName,'webinar'),in_person_course:emptyCourseDraft(organisationName,'in_person_course'),...(initial?{[initial.type]:courseFormToLocal(initial.form,initial.type,zone,initial)}:{})}));
 const [step,setStep]=useState<'details'|'builder'|'preview'>('details'),[chapters,setChapters]=useState<CourseChapter[]>(initial?.chapters??[]),[error,setError]=useState('');
 const [previewChapters,setPreviewChapters]=useState<CourseChapter[]>([]),[previewBusy,setPreviewBusy]=useState(false);
 const [blocked,setBlocked]=useState<Record<string,boolean>>({});
 const onBlocked=useCallback((key:string,busy:boolean)=>setBlocked(old=>old[key]===busy?old:{...old,[key]:busy}),[]);
 const current=values[type],busy=saving||Object.values(blocked).some(Boolean);
 useEffect(()=>{onBusy?.(busy||previewBusy);return()=>onBusy?.(false);},[busy,previewBusy,onBusy]);
 const [imported,setImported]=useState<ImportedDocument|null>(null);
 function selectDocument(doc:ImportedDocument|null){
   setImported(doc); setDirty(true); setError(''); setNotice('');
   if(!doc)return;
   setValues(previous=>{
     const course={...previous.online_course};
     for(const key of ['title','description','duration','language'] as const){
       if(!course[key] || course[key]===imported?.details[key]) course[key]=doc.details[key];
     }
     return {...previous,online_course:course};
   });
 }
 function materialForCourse(){
   if(type!=='online_course')return [];
   if(!imported)return chapters;
   const existing=chapters.filter(c=>c.title.trim()||c.lessons.length);
   const next=[...existing,...imported.chapters];
   if(next.length>100||JSON.stringify(next).length>1900000)throw new Error('This combined course is too large. Split it into smaller courses.');
   return next;
 }
 function continueCourse(){if(!current.title.trim()||!current.description.trim()){setFieldErrors({title:current.title.trim()?undefined:'Enter a course title.',description:current.description.trim()?undefined:'Enter a course description.'});setError('Enter a course title and description.');return;}setFieldErrors({});setError('');try{const next=materialForCourse();setChapters(next.length?next:[{id:crypto.randomUUID(),title:'',lessons:[]}]);setImported(null);setStep('builder');}catch(e){setError(e instanceof Error?e.message:'Could not import document.');}}
 async function saveCourse(status:'draft'|'published'){setFieldErrors({});setSaving(true);setError('');setNotice('');try{const material=materialForCourse();const response=await fetch('/api/academy/courses',{method:'POST',headers:{'Content-Type':'application/json','X-Weldoo-Viewer':viewerId},body:JSON.stringify({id:identities[type].id,updatedAt:identities[type].updatedAt,type,status,timeBasis:'utc',originalTimes:initial?{startsAt:initial.startsAt,endsAt:initial.endsAt}:undefined,form:courseFormToUtc(current,type,zone,initial),chapters:material})});const result=await response.json();if(!response.ok)throw new Error(result.message??'Could not save the course.');if(type==='online_course'&&imported){setChapters(material);setImported(null);}setDirty(false);setIdentities(old=>({...old,[type]:{id:result.id,updatedAt:result.updatedAt}}));setNotice(status==='draft'?'Draft saved':'Course published');if(onSaved){onSaved();}else if(status==='published'){router.push('/academy?coursePublished=1');router.refresh();}}catch(e){setError(e instanceof Error?e.message:'Could not save the course.');}finally{setSaving(false);}}
 async function previewCourse(){setPreviewBusy(true);setError('');try{const response=await fetch('/api/academy/preview',{method:'POST',headers:{'Content-Type':'application/json','X-Weldoo-Viewer':viewerId},body:JSON.stringify(chapters)});const result=await response.json();if(!response.ok)throw new Error(result.message??'Could not load the preview.');setPreviewChapters(result.chapters);setStep('preview');}catch(e){setError(e instanceof Error?e.message:'Could not load the preview.');}finally{setPreviewBusy(false);}}
 if(step==='preview')return <section data-save-pending={busy||previewBusy?"true":undefined} data-dirty={dirty?'true':undefined}><CoursePlayerV23 courseId="preview" title={current.title} chapters={previewChapters} navigation={{href:returnHref,label:'Back to Academy'}} viewerId={viewerId} initialCompleted={[]} progressError={false} preview onReturn={()=>setStep('builder')}/></section>;
 if(step==='builder')return <section data-save-pending={busy||previewBusy?"true":undefined} data-dirty={dirty?'true':undefined}><CourseBuilderV23 onPreview={previewCourse} previewBusy={previewBusy||saving} previewError={error} notice={notice} onSaveDraft={()=>saveCourse('draft')} onPublish={()=>saveCourse('published')} viewerId={viewerId} title={current.title} chapters={chapters} onChange={next=>{setDirty(true);setChapters(next);}} onBack={()=>setStep('details')}/></section>;
 return <><section data-form-scope data-save-pending={busy||previewBusy?"true":undefined} data-dirty={dirty?"true":undefined}><FormErrorSummary message={error} errors={fieldErrors}/><div className={initial?"sr-only":"mb-torch-24"}><h1 className="text-size-auth-title font-extrabold">{initial?'Edit course':'Create course'}</h1><p className="mt-torch-4 text-sm text-weldoo-muted">{organisationName}</p></div><div className="rounded-2xl border border-weldoo-border-light bg-white p-torch-20 torch-wide:p-torch-24"><div className="mb-torch-20 grid grid-cols-3 gap-torch-10" role="group" aria-label="Course type">
      {types.map(option => (
        <button key={option.value} type="button" disabled={busy} aria-pressed={type===option.value}
          onClick={()=>{setDirty(true);setType(option.value);}}
          className="rounded-torch-cta border-2 border-weldoo-border-light bg-white px-torch-10 py-torch-14 text-center hover:border-weldoo-indigo hover:bg-weldoo-bg aria-pressed:border-weldoo-indigo aria-pressed:bg-weldoo-bg-strong">
          <svg aria-hidden="true" className="mx-auto mb-torch-12 size-10 text-weldoo-indigo" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{option.icon}</svg>
          <span className="block pt-torch-8 text-size-meta font-bold">{option.label}</span>
        </button>
      ))}
    </div><fieldset disabled={saving||blocked.document}><CourseFieldsV23 documentField={<CourseDocumentField value={imported} onChange={selectDocument} onBusy={reading=>onBlocked('document',reading)}/>} errors={fieldErrors} key={type} type={type} value={current} onChange={patch=>{setDirty(true);setValues(old=>({...old,[type]:{...old[type],...patch}}));}} viewerId={viewerId} onBlocked={onBlocked}/></fieldset></div>{notice?<p role="status" className="mt-torch-12 text-sm text-green-700">{notice}</p>:null}<footer className="torch-create-actions mt-torch-20 grid grid-cols-[auto_minmax(0,1fr)_minmax(0,1fr)] items-stretch gap-torch-8 torch-mobile:-mx-torch-16 torch-mobile:[&_.torch-button]:min-w-0 torch-mobile:[&_.torch-button]:px-torch-8 torch-wide:flex torch-wide:items-center torch-wide:justify-between"><button type="button" disabled={busy} onClick={()=>dirty?setCancelOpen(true):leave()} className="torch-button torch-button-secondary torch-button-md">Cancel</button><div className="contents torch-wide:flex torch-wide:items-center torch-wide:gap-torch-8"><button type="button" disabled={busy} onClick={()=>saveCourse('draft')} className="torch-button torch-button-secondary torch-button-md">Save as draft</button><button type="button" disabled={busy} onClick={()=>type==='online_course'?continueCourse():saveCourse('published')} className="torch-button torch-button-primary torch-button-md">{type==='online_course'?'Continue →':'Publish course'}</button></div></footer></section><FeedDialog open={cancelOpen} onOpenChange={setCancelOpen} title="Leave without saving?" footer={<><Button variant="secondary" onClick={()=>setCancelOpen(false)}>Keep editing</Button><Button variant="danger" onClick={leave}>Discard changes</Button></>}><p>Your changes have not been saved.</p></FeedDialog></>;
}

export function CourseCreateV23(props:React.ComponentProps<typeof CourseCreateEditor>){const zone=useViewerZone();return <CourseCreateEditor key={zone} {...props}/>;}
