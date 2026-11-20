"use client";
import {useState} from "react";
import {COURSE_LANGUAGES,COURSE_ROLES,courseLanguageLabel} from "@/lib/academy/discovery";
import {Select} from "@/components/ui";
import type {CourseEventFieldErrors} from "@/lib/validators/course-event";
export function CourseDiscoveryFields({roles=[],language,errors}:{roles?:string[];language?:string|null;errors?:CourseEventFieldErrors}) {
 const [selected,setSelected]=useState(roles);
 return <section className="space-y-torch-16"><Select label="Course language" name="courseLanguage" id="courseLanguage" defaultValue={language??""} error={errors?.courseLanguage}><option value="">Not specified</option>{COURSE_LANGUAGES.map(code=><option key={code} value={code}>{courseLanguageLabel(code)}</option>)}</Select><fieldset><legend className="mb-torch-8 text-sm font-semibold text-weldoo-slate">Course audience roles (optional)</legend><p className="mb-torch-8 text-xs text-weldoo-muted">Choose the intended roles. Unspecified courses do not match a role filter.</p><input type="hidden" name="courseRoles" value={JSON.stringify(selected)}/><div className="flex flex-wrap gap-torch-8">{COURSE_ROLES.map(role=><button type="button" key={role.value} aria-pressed={selected.includes(role.value)} className={`min-h-11 rounded-full border px-torch-12 text-xs ${selected.includes(role.value)?"border-weldoo-indigo bg-weldoo-indigo text-white":"border-weldoo-border-light text-weldoo-slate"}`} onClick={()=>setSelected(selected.includes(role.value)?selected.filter(v=>v!==role.value):[...selected,role.value])}>{role.label}</button>)}</div>{errors?.courseRoles?<p role="alert" className="mt-torch-8 text-xs text-red-700">{errors.courseRoles}</p>:null}</fieldset></section>;
}
