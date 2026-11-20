"use client";
import {JobOwnerActions} from "@/components/jobs/job-owner-actions";
import Link from "next/link";
import {useState} from "react";
import {useRouter} from "next/navigation";
import {FeedDialog} from "@/components/feed/feed-dialog";
import {JobFormV23} from "@/components/jobs/job-form-v23";
import type {CompanyForJobs,CompanyJob} from "@/lib/jobs/company-management";
export function JobManagementV23({company,jobs,initialJob,viewerId,returnHref,actionsEnabled=false}:{company:CompanyForJobs;jobs:CompanyJob[];initialJob:CompanyJob|null;viewerId:string;returnHref:string;actionsEnabled?:boolean}){
 const router=useRouter();const [editing,setEditing]=useState(initialJob),[busy,setBusy]=useState(false);
 function close(){if(busy)return;setEditing(null);router.replace(returnHref);}
 return <><section className="rounded-xl border border-weldoo-border-light bg-white p-torch-20"><div className="mb-torch-16 flex items-center justify-between gap-torch-12"><h2 className="font-bold">Posted</h2><Link prefetch={false} className="rounded-full bg-weldoo-indigo px-torch-16 py-torch-8 text-sm font-semibold text-white" href={`/jobs/create?returnTo=${encodeURIComponent(returnHref)}`}>+ Post a job</Link></div>
 {jobs.length?jobs.map(job=><div key={job.id} className="flex items-center justify-between gap-torch-12 border-t border-weldoo-border-light py-torch-16"><div className="min-w-0"><Link prefetch={false} href={job.status==="published"?`/jobs/${job.id}`:`/company/jobs?job=${job.id}&returnTo=${encodeURIComponent(returnHref)}`} className="break-words text-sm font-bold">{job.title}</Link><p className="mt-torch-4 text-xs text-weldoo-muted">{job.display_company_name??company.name} · {job.location??company.location}</p>{job.status==="draft"?<span className="text-xs text-weldoo-muted">Draft</span>:null}</div><button type="button" aria-label={`Edit ${job.title}`} className="min-h-11 shrink-0 px-torch-12 text-sm font-semibold text-weldoo-indigo" onClick={()=>setEditing(job)}>Edit</button>{actionsEnabled?<JobOwnerActions jobId={job.id} title={job.title} status={job.status} hidden={Boolean(job.hidden_previous_status)} viewerId={viewerId}/>:null}</div>):<p className="py-torch-20 text-center text-sm text-weldoo-muted">No jobs posted yet</p>}
 </section><FeedDialog open={Boolean(editing)} title="Edit job" size="wide" busy={busy} onOpenChange={open=>{if(!open)close();}}>{editing?<JobFormV23 key={editing.id} job={editing} company={company} viewerId={viewerId} returnHref={returnHref} onBusyChange={setBusy} onCancel={close} onSaved={()=>{setEditing(null);router.replace(returnHref);router.refresh();}}/>:null}</FeedDialog></>;
}
