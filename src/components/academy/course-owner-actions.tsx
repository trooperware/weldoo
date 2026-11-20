"use client";
import {useRef,useState} from 'react';
import {useRouter} from 'next/navigation';
import {FeedDialog} from '@/components/feed/feed-dialog';
import {Button} from '@/components/ui';
export function CourseOwnerActions({courseId,viewerId,title,hidden=false,visibilityAvailable=true}:{courseId:string;viewerId:string;title:string;hidden?:boolean;visibilityAvailable?:boolean}){
 const router=useRouter(),flight=useRef(false);const [open,setOpen]=useState(false),[pending,setPending]=useState(false),[error,setError]=useState<string|null>(null);
 async function run(action:'hide'|'show'|'delete'){
  if(flight.current)return;flight.current=true;setPending(true);setError(null);
  try{const response=await fetch(`/api/academy/courses/${courseId}/manage`,{method:'POST',headers:{'Content-Type':'application/json','X-Weldoo-Viewer':viewerId},body:JSON.stringify({action})});const data=await response.json().catch(()=>null);
   if(!response.ok||data?.status!=='success'||data?.courseId!==courseId||(action==='delete'?data?.deleted!==true:data?.hidden!==(action==='hide')))throw new Error(data?.message||'Could not confirm the change. Please retry.');
   setOpen(false);router.refresh();
  }catch(e){setError(e instanceof Error?e.message:'Could not update the course.');}finally{flight.current=false;setPending(false);}
 }
 const cls='inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-weldoo-muted hover:bg-weldoo-indigo/5 disabled:opacity-40';
 return <><button type="button" className={cls} aria-label={`${hidden?'Show':'Hide'} course: ${title}`} title={visibilityAvailable?(hidden?'Show':'Hide'):'Course visibility is not available yet.'} disabled={pending||!visibilityAvailable} onClick={()=>void run(hidden?'show':'hide')}><svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>{hidden?<path d="m3 3 18 18"/>:null}</svg></button><button type="button" className={cls+' hover:text-red-700'} aria-label={`Delete course: ${title}`} title="Delete" disabled={pending} onClick={()=>{setError(null);setOpen(true);}}><svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M3 6h18M19 6l-1 14H6L5 6M9 6V3h6v3M10 10v7m4-7v7"/></svg></button>
 {error&&!open?<p role="alert" className="max-w-40 text-xs text-red-700">{error}</p>:null}
 <FeedDialog open={open} onOpenChange={setOpen} busy={pending} title="Delete course" description={`Are you sure you want to permanently delete ${title}? This cannot be undone.`} footer={<><Button variant="ghost" disabled={pending} onClick={()=>setOpen(false)}>Cancel</Button><Button variant="danger" disabled={pending} onClick={()=>void run('delete')}>Delete</Button></>}>{error?<p role="alert" className="text-sm text-red-700">{error}</p>:null}</FeedDialog></>;
}
