"use client";
import { useEffect, useRef } from "react";
export function FormErrorSummary({message,errors={}}:{message?:string;errors?:Record<string,string|undefined>}) {
  const ref=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    if(!message&&!Object.values(errors).some(Boolean))return;
    const form=ref.current?.closest('form, [data-form-scope]');
    const field=form?.querySelector<HTMLElement>('[aria-invalid="true"]');
    (field??ref.current)?.focus({preventScroll:true});
    (field??ref.current)?.scrollIntoView({block:'center',behavior:'auto'});
  },[message,errors]);
  if(!message&&!Object.values(errors).some(Boolean))return null;
  return <div ref={ref} role="alert" tabIndex={-1} className="torch-error-summary"><p>{message??'Please review the highlighted fields.'}</p>{Object.values(errors).filter(Boolean).length>1?<ul>{Object.entries(errors).filter(([,value])=>value).map(([key,value])=><li key={key}>{value}</li>)}</ul>:null}</div>;
}
