'use client';
import {useRef,useState} from 'react';
import {useRouter} from 'next/navigation';
import {FeedDialog} from '@/components/feed/feed-dialog';
import {CourseCreateV23} from './course-create-v23';
import type {CourseEditData} from '@/lib/academy/course-authoring-read';
export function CourseEditButton({courseId,title,viewerId,returnHref}:{courseId:string;title:string;viewerId:string;returnHref:string}){
 const router=useRouter(),sequence=useRef(0);
 const [open,setOpen]=useState(false),[data,setData]=useState<CourseEditData|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 async function load(){const request=++sequence.current;setOpen(true);setData(null);setError('');try{const response=await fetch(`/api/academy/courses/${courseId}`,{headers:{'X-Weldoo-Viewer':viewerId},cache:'no-store'});const result=await response.json();if(!response.ok)throw new Error(result.message??'Could not load your course.');if(request===sequence.current)setData(result);}catch(e){if(request===sequence.current)setError(e instanceof Error?e.message:'Could not load your course.');}}
 function close(){if(busy)return;sequence.current++;setOpen(false);setData(null);}
 return <><button type="button" title="Edit" aria-label={`Edit course: ${title}`} onClick={load} className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-weldoo-muted hover:bg-weldoo-indigo/5"><svg aria-hidden="true" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7M18 2l4 4-12 12-5 1 1-5Z"/></svg></button><FeedDialog title="Edit course" open={open} onOpenChange={value=>{if(!value)close();}} busy={busy} size="applicants">{error?<div><p role="alert" className="text-sm text-red-600">{error}</p><button type="button" onClick={load} className="min-h-11 text-sm text-weldoo-indigo">Retry</button></div>:data?<CourseCreateV23 key={data.id} initial={data} organisationName={data.form.instructor} returnHref={returnHref} viewerId={viewerId} onCancel={close} onBusy={setBusy} onSaved={()=>{sequence.current++;setOpen(false);setData(null);router.refresh();}}/>:<p role="status">Loading course…</p>}</FeedDialog></>;
}
