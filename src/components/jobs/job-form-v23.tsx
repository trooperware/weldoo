"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { FeedDialog } from "@/components/feed/feed-dialog";
import { FormErrorSummary } from "@/components/ui/form-error-summary";
import { Input, Select, Textarea } from "@/components/ui";
import { JobSkillsField } from "@/components/jobs/job-skills-field";
import { JobAttachmentField } from "@/components/jobs/job-attachment-field";
import { jobRequirementsForForm } from "@/lib/jobs/form-v23";
import { salaryChoices, salaryChoiceLabel, salarySelection, salaryForSave } from "@/lib/jobs/salary-range";
import { formatJobSalary } from "@/lib/jobs/presentation";
import type { CompanyJob, CompanyForJobs } from "@/lib/jobs/company-management";
import type { JobFieldErrors } from "@/lib/validators/job";

const subscribeReady=()=>()=>{};
const clientReady=()=>true;
const serverReady=()=>false;
const responseSchema=z.object({status:z.enum(["success","error"]),jobId:z.string().uuid().optional(),message:z.string().optional(),errors:z.record(z.string(),z.string()).optional()});
export function JobFormV23({company,viewerId,job,returnHref="/jobs",onSaved,onCancel,onBusyChange}:{company:CompanyForJobs;viewerId:string;job?:CompanyJob|null;returnHref?:string;onSaved?:(id:string)=>void;onCancel?:()=>void;onBusyChange?:(busy:boolean)=>void}) {
  const [dirty,setDirty]=useState(false),[cancelOpen,setCancelOpen]=useState(false);
  useEffect(()=>{if(!dirty)return;const warn=(event:BeforeUnloadEvent)=>{event.preventDefault();};window.addEventListener("beforeunload",warn);return()=>window.removeEventListener("beforeunload",warn);},[dirty]);
  const ready=useSyncExternalStore(subscribeReady,clientReady,serverReady);
  const router=useRouter(),lock=useRef(false),requestId=useRef<string|null>(null);
  const [pending,setPending]=useState(false),[attachmentBusy,setAttachmentBusy]=useState(false),[error,setError]=useState(""),[errors,setErrors]=useState<JobFieldErrors>({});
  const [savedIdentity,setSavedIdentity]=useState(job?{id:job.id,status:job.status}:null);
  const [notice,setNotice]=useState("");
  useEffect(()=>{onBusyChange?.(pending||attachmentBusy);},[pending,attachmentBusy,onBusyChange]);
  const initialSalary=job?.salary_text??(job?formatJobSalary(job):null)??"";
  const initialRange=salarySelection(job);
  const [minimum,setMinimum]=useState(initialRange.minimum),[maximum,setMaximum]=useState(initialRange.maximum);
  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault(); if(lock.current||attachmentBusy)return;
    const form=new FormData(event.currentTarget),button=(event.nativeEvent as SubmitEvent).submitter;
    const status=button instanceof HTMLButtonElement?button.value:"draft";
    form.set("status",status);form.set("formVersion","v23");
    if(savedIdentity){form.set("jobId",savedIdentity.id);form.set("expectedStatus",savedIdentity.status);}
    // Preserve legacy fields that v23 no longer exposes, including benefits.
    for(const [field,value] of Object.entries({applicationMode:job?.application_mode??"weldoo",applicationDeadline:job?.application_deadline??"",externalApplyUrl:job?.external_apply_url??"",experienceLevel:job?.experience_level??"",responsibilities:job?.responsibilities??"",requirements:job?.requirements??"",benefits:JSON.stringify(job?.benefits??[]),skills:JSON.stringify(job?.skills??[]),tools:JSON.stringify(job?.tools??[]),requiredCertifications:JSON.stringify(job?.required_certifications??[]),travelRequired:String(job?.travel_required??false)}))form.set(field,value);
    for (const [name,value] of Object.entries(salaryForSave(minimum,maximum,job))) form.set(name,value);
    lock.current=true;setPending(true);setError("");setErrors({});setNotice("");
    try {
      if(!savedIdentity)requestId.current??=crypto.randomUUID();
      const response=await fetch("/api/company/jobs",{method:"POST",headers:{"X-Weldoo-Viewer":viewerId,...(!savedIdentity?{"X-Weldoo-Job-Request":requestId.current!}:{})},body:form});
      const parsed=responseSchema.safeParse(await response.json().catch(()=>null));
      if(!parsed.success)throw new Error("The save could not be confirmed. Review My Jobs before retrying.");
      if(!response.ok||parsed.data.status!=="success"){setErrors(parsed.data.errors??{});setError(parsed.data.message??"Please review the highlighted fields.");return;}
      if(!parsed.data.jobId)throw new Error("The save could not be confirmed. Review My Jobs before retrying.");
      setDirty(false);
      setSavedIdentity({id:parsed.data.jobId,status:status as CompanyJob["status"]});
      if(onSaved)onSaved(parsed.data.jobId);
      else if(status==="published") router.push(`/jobs?job=${parsed.data.jobId}`);
      else setNotice("Draft saved");
      router.refresh();
    } catch(reason){setError(reason instanceof Error?reason.message:"Could not save this job.");}
    finally{lock.current=false;setPending(false);}
  }
  const leave=()=>onCancel?onCancel():router.push(returnHref);
  return <><form data-save-pending={pending||attachmentBusy?"true":undefined} data-dirty={dirty?"true":undefined} onChangeCapture={()=>setDirty(true)} noValidate method="post" action="/api/company/jobs" onSubmit={submit} className="space-y-torch-20">
    <FormErrorSummary message={error} errors={errors}/>
    <fieldset disabled={!ready||pending} className="space-y-torch-24 rounded-2xl border border-weldoo-border-light bg-white p-torch-20 torch-wide:p-torch-24">
      <Input id="job-title" name="title" label="Job title *" defaultValue={job?.title??""} placeholder="e.g. Senior Welding Engineer" error={errors.title}/>
      <div className="grid grid-cols-2 gap-torch-12 torch-wide:gap-torch-16"><Input id="job-company" name="displayCompanyName" label="Company *" defaultValue={job?.display_company_name??company.name} placeholder="Company name" error={errors.displayCompanyName}/><Input id="job-location" name="location" label="Location *" defaultValue={job?.location??""} placeholder="e.g. Barcelona, Spain" error={errors.location}/></div>
      <div className="grid grid-cols-2 gap-torch-12 torch-wide:gap-torch-16"><Select id="job-mode" name="workMode" label="Work mode" defaultValue={job?.work_mode??"hybrid"} error={errors.workMode}><option value="hybrid">Hybrid</option><option value="remote">Remote</option><option value="on_site">On-site</option></Select><Select id="job-type" name="contractType" label="Job type" defaultValue={job?.contract_type??"full_time"} error={errors.contractType}><option value="full_time">Full-time</option><option value="part_time">Part-time</option><option value="contract">Contract</option><option value="internship">Internship</option>{job?.contract_type==="freelance"?<option value="freelance">Freelance</option>:null}{job?.contract_type==="temporary"?<option value="temporary">Temporary</option>:null}</Select></div>
      <div className="grid grid-cols-1 gap-torch-12 sm:grid-cols-2 torch-wide:gap-torch-16"><fieldset className="min-w-0">
        <legend className="torch-field-label">Salary range</legend>
        <div className="mt-torch-6 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-torch-8">
          <Select aria-label="Minimum salary" value={minimum} onChange={e=>setMinimum(e.target.value)} error={errors.salaryMin}>
            <option value="">Min</option>{initialRange.minimum==="legacy"&&<option value="legacy">{initialSalary||"Current salary"}</option>}
            {salaryChoices.map(value=><option key={value} value={value}>{salaryChoiceLabel(value)}</option>)}
          </Select><span aria-hidden="true">–</span>
          <Select aria-label="Maximum salary" value={maximum} onChange={e=>{setMaximum(e.target.value);if(minimum==="legacy")setMinimum("");}} error={errors.salaryMax}>
            <option value="">Max</option>{salaryChoices.map(value=><option key={value} value={value}>{salaryChoiceLabel(value)}</option>)}
          </Select>
        </div></fieldset><Input id="job-area" name="area" label="Area / Department" defaultValue={job?.area??""} placeholder="e.g. Engineering, Quality" error={errors.area}/></div>
      <div className="border-t border-weldoo-border-light pt-torch-24"><Textarea id="job-description" name="description" label="Job description *" defaultValue={job?.description??""} placeholder="Describe the role, responsibilities and goals…" rows={5} error={errors.description}/></div>
      <div className="border-t border-weldoo-border-light pt-torch-24"><JobSkillsField initialRoles={job?.professional_roles} initialRequirements={jobRequirementsForForm(job)} initialProducts={job?.job_products}/>{errors.professionalRoles||errors.skillRequirements||errors.jobProducts?<p role="alert" className="mt-torch-8 text-sm text-red-600">{errors.professionalRoles??errors.skillRequirements??errors.jobProducts}</p>:null}</div>
      <div className="border-t border-weldoo-border-light pt-torch-24"><JobAttachmentField initial={job?.attachments} viewerId={viewerId} onBusyChange={setAttachmentBusy}/>{errors.attachments?<p role="alert" className="mt-torch-8 text-sm text-red-600">{errors.attachments}</p>:null}</div>
    </fieldset>
    {notice?<p role="status" className="text-sm font-semibold text-weldoo-indigo">{notice}</p>:null}
    <div className="torch-create-actions flex flex-wrap items-center justify-between gap-torch-8"><Button variant="secondary" disabled={!ready||pending||attachmentBusy} onClick={()=>dirty?setCancelOpen(true):leave()}>Cancel</Button><div className="flex gap-torch-8"><Button type="submit" value="draft" disabled={!ready||pending||attachmentBusy} variant="secondary">Save as draft</Button><Button type="submit" value="published" disabled={!ready||pending||attachmentBusy} >{pending?"Saving…":"Publish job"}</Button></div></div>
  </form><FeedDialog open={cancelOpen} onOpenChange={setCancelOpen} title="Leave without saving?" footer={<><Button variant="secondary" onClick={()=>setCancelOpen(false)}>Keep editing</Button><Button variant="danger" onClick={leave}>Discard changes</Button></>}><p>Your changes have not been saved.</p></FeedDialog></>;
}
