"use client";
import { MobileCreateLink } from "@/components/ui/mobile-controls";
import { DateRange } from "@/components/ui/date-range";
import { LiveSearch } from "@/components/ui/live-search";
import { FilterSheet } from "@/components/ui/filter-sheet";
import { Radio } from "@/components/ui/choice";
import { useMobile } from "@/components/ui/use-mobile";
import Link from 'next/link';
import {useEffect,useState,useTransition,type ReactNode} from 'react';
import {useRouter} from 'next/navigation';
import {getAcademyHref,type AcademyFilters} from '@/lib/academy/queries';
import {COURSE_LANGUAGES,COURSE_ROLES,courseLanguageLabel} from '@/lib/academy/discovery';
const types=[['online_course','Online training'],['webinar','Webinar'],['in_person_course','In person']] as const;
const levels=[['basic','Basic'],['intermediate','Intermediate'],['advanced','Advanced']] as const;
function Filter({label,active,children,reset,count,pending}:{label:string;active:boolean;children:ReactNode;reset:()=>void;count:number;pending:boolean}) {
 const mobile=useMobile(),[open,setOpen]=useState(false);
 const chip=`torch-filter-chip ${active?'active':''}`;
 if(mobile)return <><button className={chip} type="button" aria-haspopup="dialog" aria-expanded={open} onClick={()=>setOpen(true)}>{label}<span aria-hidden="true">⌄</span></button><FilterSheet title={label} open={open} onClose={()=>setOpen(false)} resultCount={count} pending={pending} reset={<button type="button" onClick={reset}>Reset</button>}>{children}</FilterSheet></>;
 return <details name="academy-filters" className="relative"><summary className={chip+' list-none cursor-pointer'}>{label}<span aria-hidden="true">⌄</span></summary><div className="absolute left-0 top-full z-torch-raised mt-torch-8 max-h-[50dvh] min-w-52 overflow-auto rounded-xl border border-weldoo-border-light bg-white p-torch-16 shadow-torch-lg">{children}<button type="button" onClick={reset} className="mt-torch-8 min-h-11 text-size-ui text-torch-indigo">Reset</button></div></details>;
}
export function AcademyFiltersV23({filters,canCreate,totalCount}:{filters:AcademyFilters;canCreate:boolean;totalCount:number}){
 const router=useRouter(),[pending,startTransition]=useTransition(),[dates,setDates]=useState({from:filters.dateFrom??'',to:filters.dateTo??''});
 // eslint-disable-next-line react-hooks/set-state-in-effect -- Date fields follow browser URL navigation.
 useEffect(()=>{setDates({from:filters.dateFrom??'',to:filters.dateTo??''});},[filters.dateFrom,filters.dateTo]);
 function apply(change:Partial<AcademyFilters>){startTransition(()=>router.push(getAcademyHref({...filters,...change,page:1}),{scroll:false}));}
 function choices(label:string,field:'type'|'level'|'role'|'language',values:ReadonlyArray<readonly[string,string]>){const value=filters[field];return <Filter label={label} active={Boolean(value)} reset={()=>apply({[field]:undefined})} count={totalCount} pending={pending}><div role="group" aria-label={label}>{(field==='type'?[['','All types'],...values]:values).map(([key,text])=><Radio sheet key={key} label={text} name={`academy-${field}`} checked={(value??'')===key} onChange={()=>apply({[field]:key||undefined})}/>)}</div></Filter>;}
 function changeDate(key:'from'|'to',value:string){const next={...dates,[key]:value};setDates(next);if(!next.from||!next.to||next.from<=next.to)apply({dateFrom:next.from||undefined,dateTo:next.to||undefined});}
 return <div aria-busy={pending} className="torch-catalog-header">
 <div className="torch-catalog-chips">{choices('Type','type',types)}
 <Filter label="Date" active={Boolean(filters.dateFrom||filters.dateTo)} count={totalCount} pending={pending} reset={()=>{setDates({from:'',to:''});apply({dateFrom:undefined,dateTo:undefined});}}><DateRange from={dates.from} to={dates.to} onChange={changeDate} onClear={()=>{setDates({from:'',to:''});apply({dateFrom:undefined,dateTo:undefined});}} error={dates.from&&dates.to&&dates.from>dates.to?'End date must follow start date.':undefined}/></Filter>
 {choices('Level','level',levels)}{choices('Role','role',COURSE_ROLES.map(r=>[r.value,r.label]))}{choices('Language','language',COURSE_LANGUAGES.map(code=>[code,courseLanguageLabel(code)]))}</div>
 <LiveSearch label="Search courses" placeholder="Search courses…" className="torch-catalog-search"/>
 {canCreate?<MobileCreateLink label="Create course" href={`/academy/create?returnTo=${encodeURIComponent(getAcademyHref(filters))}`}/> : null}
 {canCreate?<Link className="torch-button torch-button-create torch-button-sm hidden torch-wide:inline-flex" href={`/academy/create?returnTo=${encodeURIComponent(getAcademyHref(filters))}`}>+ Create course</Link>:null}
 </div>;
}
