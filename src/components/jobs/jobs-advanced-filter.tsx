"use client";
import {useId,useState,useTransition} from 'react';
import {useRouter} from 'next/navigation';
import {FeedDialog} from '@/components/feed/feed-dialog';
import {FilterSheet} from '@/components/ui/filter-sheet';
import {Checkbox} from '@/components/ui/choice';
import {Button} from '@/components/ui/button';
import {useMobile} from '@/components/ui/use-mobile';
import {SKILL_CATALOG,skillDisplayLabel} from '@/lib/constants/profile-skills';
import {getJobsHref,type JobFilters} from '@/lib/jobs/queries';
const groups=[
 {key:'welderTypes',group:'welder_type',label:'Type of welder',values:SKILL_CATALOG.welder_type.values},
 {key:'positions',group:'welding_position',label:'Welding positions',values:SKILL_CATALOG.welding_position.values},
 {key:'materials',group:'material',label:'Welding materials',values:SKILL_CATALOG.material.values},
 {key:'inspectionMethods',group:'inspection_method',label:'Inspection methods',values:SKILL_CATALOG.inspection_method.values},
 {key:'processes',group:'welding_process',label:'Welding processes',values:SKILL_CATALOG.welding_process.values},
] as const;
type Key=(typeof groups)[number]['key'];
const count=(filters:JobFilters)=>groups.reduce((n,group)=>n+(filters[group.key]?.length??0),0);
function Dialog({filters,resultCount,onClose}:{filters:JobFilters;resultCount:number;onClose:()=>void}){
 const router=useRouter(),id=useId(),mobile=useMobile();
 const [draft,setDraft]=useState(filters),[error,setError]=useState<string|null>(null),[pending,startTransition]=useTransition();
 const current=mobile?filters:draft;
 function update(next:JobFilters){setError(null);if(mobile)startTransition(()=>router.replace(getJobsHref({...next,page:1}),{scroll:false}));else setDraft(next);}
 function select(key:Key,value:string,checked:boolean){const values=current[key]??[];if(checked&&!values.includes(value)&&values.length>=24){setError('Select up to 24 values per category.');return;}update({...current,[key]:checked?[...new Set([...values,value])]:values.filter(x=>x!==value)});}
 const reset=()=>update({...current,welderTypes:[],positions:[],materials:[],inspectionMethods:[],processes:[]});
 function apply(){router.push(getJobsHref({...draft,page:1}),{scroll:false});onClose();}
 const content=<form id={id} onSubmit={event=>{event.preventDefault();if(mobile)onClose();else apply();}} className="torch-job-filter-groups">
  {error?<p role="alert" className="text-size-ui text-torch-danger">{error}</p>:null}
  {groups.map(group=><fieldset key={group.key} disabled={pending}><legend>{group.label}</legend><div className="grid torch-wide:grid-cols-3 torch-wide:gap-x-torch-12">{[...new Set([...group.values,...current[group.key]??[]])].map(value=><Checkbox key={value} sheet={mobile} checked={current[group.key]?.includes(value)??false} label={skillDisplayLabel(group.group,value)} onChange={event=>select(group.key,value,event.target.checked)}/>)}</div></fieldset>)}
 </form>;
 return mobile?<FilterSheet title="Advanced filter" open onClose={onClose} pending={pending} resultCount={resultCount} reset={<button type="button" disabled={pending} onClick={reset}>Reset</button>}>{content}</FilterSheet>:<FeedDialog open onOpenChange={open=>{if(!open)apply();}} size="wide" title="Advanced filter" bodyClassName="p-torch-24" footer={<div className="flex w-full justify-between gap-torch-12"><Button variant="ghost" onClick={reset}>Clear all filters</Button><Button onClick={apply}>Apply ({count(draft)} active)</Button></div>}>{content}</FeedDialog>;
}
export function JobsAdvancedFilter({filters,resultCount}:{filters:JobFilters;resultCount:number}){
 const [open,setOpen]=useState(false),active=count(filters);
 return <><button className={`torch-filter-chip torch-jobs-advanced ${active?'active':''}`} aria-label="Advanced filter" aria-haspopup="dialog" aria-expanded={open} onClick={()=>setOpen(true)} type="button"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M4 6h16M8 12h8M11 18h2"/></svg><span className="torch-mobile:hidden">Advanced filter</span>{active?<span className="torch-filter-count">{active}</span>:null}</button>{open?<Dialog filters={filters} resultCount={resultCount} onClose={()=>setOpen(false)}/>:null}</>;
}
