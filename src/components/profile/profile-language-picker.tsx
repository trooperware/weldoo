"use client";
import { useId, useRef, useState } from "react";
import { PROFILE_LANGUAGES, type ProfessionalIdentity } from "@/lib/profile/identity";

export function ProfileLanguagePicker({value,onChange}:{value:ProfessionalIdentity["languages"];onChange:(next:ProfessionalIdentity["languages"])=>void}) {
  const [open,setOpen]=useState(false), [query,setQuery]=useState("");
  const id=useId(), search=useRef<HTMLInputElement>(null), button=useRef<HTMLButtonElement>(null);
  const options=[...value,...PROFILE_LANGUAGES.filter(language=>!value.includes(language))]
    .filter(language=>language.toLowerCase().includes(query.trim().toLowerCase()));
  function close(){setOpen(false);setQuery("");}
  return <div className="relative min-w-0" onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget))close();}}
    onKeyDown={event=>{if(open&&event.key==="Escape"){event.preventDefault();event.stopPropagation();close();button.current?.focus();}}}>
    <label htmlFor={id} className="torch-field-label">Languages</label>
    <button id={id} ref={button} type="button" aria-expanded={open} className={`torch-field v29-select mt-torch-6 block truncate text-left ${value.length?"":"text-weldoo-muted"}`}
      onClick={()=>open?close():setOpen(true)}>{value.join(", ")||"Select languages…"}</button>
    {open&&<div className="absolute inset-x-0 top-full z-torch-raised min-w-[150px] rounded-lg border border-weldoo-border-light bg-white p-torch-8 shadow-lg">
      <input ref={search} autoFocus aria-label="Search languages" placeholder="Search languages…" className="torch-field" value={query} onChange={event=>setQuery(event.target.value)}/>
      <div className="max-h-48 overflow-auto">{options.map(language=><label key={language} className="flex items-center gap-torch-8 p-torch-8">
        <input type="checkbox" checked={value.includes(language)} onChange={event=>{
          onChange(event.target.checked?[...value,language]:value.filter(item=>item!==language));setQuery("");search.current?.focus();
        }}/>{language}</label>)}{!options.length&&<p>No languages found.</p>}</div></div>}
  </div>;
}
