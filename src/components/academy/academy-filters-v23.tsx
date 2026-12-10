"use client";
import { MobileCreateLink } from "@/components/ui/mobile-controls";
import { DateRange } from "@/components/ui/date-range";
import { LiveSearch } from "@/components/ui/live-search";
import { FilterOptions } from "@/components/ui/filter-options";
import { Checkbox } from "@/components/ui/choice";

import Link from 'next/link';
import {useEffect,useOptimistic,useState,useTransition} from 'react';
import {useRouter} from 'next/navigation';
import {academyValues,toggleAcademyChoice,getAcademyHref,type AcademyFilters} from '@/lib/academy/queries';
import {COURSE_LANGUAGES,COURSE_ROLES,courseLanguageLabel} from '@/lib/academy/discovery';
const types=[['online_course','Online training'],['webinar','Webinar'],['in_person_course','In person']] as const;
const levels=[['basic','Basic'],['intermediate','Intermediate'],['advanced','Advanced']] as const;
export function AcademyFiltersV23({filters,canCreate,totalCount}:{filters:AcademyFilters;canCreate:boolean;totalCount:number}){
 const router=useRouter(),[pending,startTransition]=useTransition(),[dates,setDates]=useState({from:filters.dateFrom??'',to:filters.dateTo??''});
 // eslint-disable-next-line react-hooks/set-state-in-effect -- Date fields follow browser URL navigation.
 useEffect(()=>{setDates({from:filters.dateFrom??'',to:filters.dateTo??''});},[filters.dateFrom,filters.dateTo]);
 const [selection,showSelection]=useOptimistic(filters);
 function apply(change:Partial<AcademyFilters>){
   const next={...selection,...change,page:1};
   startTransition(()=>{showSelection(next);router.push(getAcademyHref(next),{scroll:false});});
 }
 function choices(label:string,field:'type'|'level'|'role'|'language',values:ReadonlyArray<readonly[string,string]>){const selected=academyValues(selection[field]);return <FilterOptions label={label} count={selected.length} reset={()=>apply({[field]:undefined})} resultCount={totalCount} pending={pending}><fieldset disabled={pending}><legend className="sr-only">{label}</legend>{values.map(([key,text])=><Checkbox sheet key={key} label={text} checked={selected.includes(key)} onChange={()=>apply(toggleAcademyChoice(selection,field,key))}/>)}</fieldset></FilterOptions>;}

 function changeDate(key:'from'|'to',value:string){const next={...dates,[key]:value};setDates(next);if(!next.from||!next.to||next.from<=next.to)apply({dateFrom:next.from||undefined,dateTo:next.to||undefined});}
 return <div aria-busy={pending} className="torch-catalog-header">
 <div className="torch-catalog-chips">{choices('Type','type',types)}
 <FilterOptions label="Date" count={Number(Boolean(filters.dateFrom||filters.dateTo))} resultCount={totalCount} pending={pending} reset={()=>{setDates({from:'',to:''});apply({dateFrom:undefined,dateTo:undefined});}}><DateRange from={dates.from} to={dates.to} onChange={changeDate} onClear={()=>{setDates({from:'',to:''});apply({dateFrom:undefined,dateTo:undefined});}} error={dates.from&&dates.to&&dates.from>dates.to?'End date must follow start date.':undefined}/></FilterOptions>
 {choices('Level','level',levels)}{choices('Role','role',COURSE_ROLES.map(r=>[r.value,r.label]))}{choices('Language','language',COURSE_LANGUAGES.map(code=>[code,courseLanguageLabel(code)]))}</div>
 <LiveSearch label="Search courses" placeholder="Search courses…" className="torch-catalog-search"/>
 {canCreate?<MobileCreateLink label="Create course" href={`/academy/create?returnTo=${encodeURIComponent(getAcademyHref(filters))}`}/> : null}
 {canCreate?<Link className="torch-button torch-button-create torch-button-sm hidden torch-wide:inline-flex" href={`/academy/create?returnTo=${encodeURIComponent(getAcademyHref(filters))}`}>+ Create course</Link>:null}
 </div>;
}
