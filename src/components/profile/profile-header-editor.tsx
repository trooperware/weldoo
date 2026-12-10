'use client';
import {useRef,useState} from 'react';
import {useRouter} from 'next/navigation';
import {FeedDialog} from '@/components/feed/feed-dialog';
import {OrganisationNameInput} from './organisation-name-input';
import {ProfileLanguagePicker} from './profile-language-picker';
import {Button} from '@/components/ui';
import {identitySchema,type ProfessionalIdentity} from '@/lib/profile/identity';

export function ProfileHeaderEditor({values,bio,about=false,initialOpen=false}:{
  values:ProfessionalIdentity;bio:string;about?:boolean;initialOpen?:boolean;
}){
 const router=useRouter(), lock=useRef(false);
 const [open,setOpen]=useState(initialOpen),[draft,setDraft]=useState(values),[biography,setBiography]=useState(bio);
 const [busy,setBusy]=useState(false),[error,setError]=useState('');
 function changeOpen(next:boolean){if(lock.current)return;setDraft(values);setBiography(bio);setError('');setOpen(next);}
 function edit<K extends keyof ProfessionalIdentity>(key:K,value:ProfessionalIdentity[K]){setDraft(previous=>({...previous,[key]:value}));}
 async function save(){
   if(lock.current)return;
   const identity=draft;
   if(!about&&(!identitySchema.safeParse(identity).success || (identity.years!==null && identity.years>50 && identity.years!==values.years))){setError('Check your name, contact details, and experience.');return;}
   lock.current=true;setBusy(true);setError('');
   try{
     const response=await fetch('/api/profile/section',{method:'POST',headers:{'Content-Type':'application/json'},
       body:JSON.stringify(about?{section:'about',payload:{bio:biography}}:{section:'identity',payload:identity})});
     if(!response.ok){setError('Could not save your changes. Please try again.');return;}
     setOpen(false);router.refresh();
   }catch{setError('Saving could not be confirmed. Reopen your profile before trying again.');}
   finally{lock.current=false;setBusy(false);}
 }
 function field(key:'firstName'|'lastName'|'headline'|'location'|'email'|'phone'|'country',label:string,type='text',placeholder?:string){
   return <label className="torch-field-label min-w-0">{label}<input className="torch-field mt-torch-6" type={type} placeholder={placeholder} required={key==='firstName'}
     value={draft[key]} onChange={event=>{const value=event.target.value;edit(key,value);}}/></label>;
 }
 return <><button aria-label={about?'Edit About':'Edit profile'} onClick={()=>changeOpen(true)} className="inline-flex h-[30px] items-center gap-torch-6 rounded-full border-[1.5px] border-weldoo-border-light px-torch-12 text-size-caption font-semibold text-weldoo-muted hover:border-weldoo-indigo hover:text-weldoo-indigo" type="button">
   <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7M18 2l4 4-12 12-5 1 1-5Z"/></svg>{about?'Edit':null}</button>
   <FeedDialog title={about?'Edit About':'Edit profile'} open={open} busy={busy} onOpenChange={changeOpen} bodyClassName="px-torch-24 py-torch-20"
     footer={<><Button variant="secondary" disabled={busy} onClick={()=>changeOpen(false)}>Cancel</Button><Button disabled={busy} onClick={save}>Save changes</Button></>}>
     <fieldset disabled={busy} className={about?'':'grid grid-cols-2 gap-torch-12 [&_.torch-field-label]:mb-0'}>
       {about?<label className="torch-field-label">About<textarea className="torch-field mt-torch-6 min-h-28" maxLength={3000} value={biography} onChange={e=>setBiography(e.target.value)}/></label>:<>
         {field('firstName','First name')}{field('lastName','Last name')}
         {field('headline','Job title')}<OrganisationNameInput value={draft.company} inputClassName="torch-field" onChange={(company,id)=>setDraft(previous=>({...previous,company,organisationId:id??null}))}/>
         <label className="torch-field-label">Years of experience<input className="torch-field mt-torch-6" placeholder="e.g. 14" type="number" min={0} max={Math.max(50,values.years??0)} step={1} value={draft.years??''} onChange={e=>edit('years',e.target.value===''?null:e.target.valueAsNumber)}/></label>
         <ProfileLanguagePicker value={draft.languages} onChange={value=>edit('languages',value)}/>
         {field('location','Location')}{field('country','Country / Region','text','e.g. Spain')}
         <fieldset className="col-span-2 mt-torch-16 min-w-0 border-t border-weldoo-border-light pt-torch-16">
           <legend className="sr-only">Contact information</legend>
           <p aria-hidden="true" className="mb-torch-12 text-size-caption font-semibold uppercase tracking-[.06em] text-weldoo-muted">Contact information</p><div className="grid grid-cols-2 gap-torch-12">{field('email','Email','email','e.g. carlos@email.com')}{field('phone','Phone number','tel','e.g. +34 617 927 165')}</div>
         </fieldset>
       </>}
     </fieldset>{error&&<p role="alert" className="mt-torch-8 text-red-700">{error}</p>}
   </FeedDialog></>;
}
