"use client";
import { useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { FeedDialog } from "@/components/feed/feed-dialog";
import { Button } from "@/components/ui";
import { BUSINESS_TYPES } from "@/lib/constants/organisation-profile";
import { FormErrorSummary } from "@/components/ui/form-error-summary";
import { organisationSectionSchema } from "@/lib/profile/organisation-sections";
import type { OrganisationEditorValues } from "@/lib/profile/organisation-sections";
const subscribeToLegacy = () => () => {};
const legacyServerSnapshot = () => false;
const fieldClass="torch-field mt-torch-6";
export function OrganisationSectionEditor({values,section="header",legacyOpen=false}:{values:OrganisationEditorValues;section?:"header"|"about";legacyOpen?:boolean}) {
 const router=useRouter(), lock=useRef(false), form=useRef<HTMLFormElement>(null);
 const legacyRequested = useSyncExternalStore(subscribeToLegacy, () => legacyOpen && (window.location.hash === "#description" ? section === "about" : section === "header"), legacyServerSnapshot);
 const [fieldErrors,setFieldErrors]=useState<Record<string,string>>({});
 const [legacyDismissed,setLegacyDismissed]=useState(false);
 const [open,setOpen]=useState(false),[draft,setDraft]=useState(values),[busy,setBusy]=useState(false),[error,setError]=useState("");
 function changeOpen(next:boolean) { if(lock.current)return; setLegacyDismissed(true);setDraft(values);setError("");setFieldErrors({});setOpen(next); }
 async function save() {
  if(lock.current)return;
  const {businessTypes:types,...fieldsToValidate}=draft;
  const checked=organisationSectionSchema.safeParse({section,payload:section==='header'?{...fieldsToValidate,businessTypes:types}:fieldsToValidate});
  if(!checked.success){setFieldErrors(Object.fromEntries(checked.error.issues.map(issue=>[String(issue.path[1]??'form'),issue.message])));return;}setFieldErrors({});
  lock.current=true;setBusy(true);setError("");
  try {
   const {businessTypes,...fields}=draft;
   const response=await fetch("/api/profile/organisation-section",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({section,payload:section==="header"?{...fields,businessTypes}:fields})});
   const result=await response.json();
   if(!response.ok){setError(result.message || "Could not save this section.");return;}
   setLegacyDismissed(true);setOpen(false);router.refresh();
  } catch {setError("Saving could not be confirmed. Reopen your profile before trying again.");}
  finally {lock.current=false;setBusy(false);}
 }
 function input(key:"name"|"sector"|"location"|"website",label:string,placeholder?:string) { return <label className="block torch-field-label">{label}{key==="name"?" *":""}<input className={fieldClass} aria-label={label+(key==="name"?" *":"")} aria-invalid={Boolean(fieldErrors[key])} aria-describedby={fieldErrors[key]?`organisation-${section}-${key}-error`:undefined} value={draft[key]} required={key==="name"} minLength={key==="name"?2:undefined} maxLength={key==="website"?2048:160} type={key==="website"?"url":"text"} placeholder={placeholder} disabled={busy} onChange={event=>setDraft({...draft,[key]:event.target.value})}/>{fieldErrors[key]?<span id={`organisation-${section}-${key}-error`} className="mt-torch-6 block text-torch-danger">{fieldErrors[key]}</span>:null}</label>; }
 return <><button type="button" aria-label={section==="about"?"Edit organisation details":"Edit profile"} title="Edit" onClick={()=>changeOpen(true)} className={`inline-flex h-8 shrink-0 items-center justify-center gap-torch-6 rounded-full border border-weldoo-border-light text-xs font-semibold text-weldoo-slate hover:border-weldoo-indigo hover:text-weldoo-indigo ${section==="about"?"px-torch-12":"w-8"}`}><svg aria-hidden width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7M18 2l4 4-12 12-5 1 1-5Z"/></svg>{section==="about"?"Edit":null}</button>
 <FeedDialog title={section==="about"?"Edit organisation details":"Edit profile"} open={open || (legacyRequested && !legacyDismissed)} busy={busy} onOpenChange={changeOpen} bodyClassName="px-torch-24 py-torch-20" footer={<><Button variant="ghost" disabled={busy} onClick={()=>changeOpen(false)}>Cancel</Button><Button disabled={busy} onClick={()=>void save()}>Save changes</Button></>}>
 <form noValidate ref={form} className="space-y-torch-16" onSubmit={event=>{event.preventDefault();void save();}}>
 {input("name","Organisation name")}
 {section==="header"?<fieldset><legend className="torch-field-label">Type of business</legend><div className="mt-torch-8 flex flex-wrap gap-torch-8">{BUSINESS_TYPES.map(item=><button type="button" key={item.value} disabled={busy} aria-pressed={draft.businessTypes.includes(item.value)} onClick={()=>setDraft({...draft,businessTypes:draft.businessTypes.includes(item.value)?draft.businessTypes.filter(value=>value!==item.value):[...draft.businessTypes,item.value]})} className={`rounded-full border px-torch-14 py-torch-6 text-size-caption font-semibold ${draft.businessTypes.includes(item.value)?"border-weldoo-indigo bg-weldoo-indigo text-white":"border-weldoo-border-light text-weldoo-slate"}`}>{item.label}</button>)}</div></fieldset>:null}
 {input("sector","Sector / Industry","e.g. Welding, NDT, Aerospace")}
 <div className="grid gap-torch-16 torch-wide:grid-cols-2">{input("location","Location")}{input("website","Website","https://yourcompany.com")}</div>
 <label className="block torch-field-label">{section==="header"?"About the organisation":"About"}<textarea className={`${fieldClass} min-h-[120px] py-torch-10 leading-torch-1-6`} value={draft.description} maxLength={4000} disabled={busy} onChange={event=>setDraft({...draft,description:event.target.value})}/></label>
 <FormErrorSummary message={error} errors={fieldErrors}/>
 </form></FeedDialog></>;
}
