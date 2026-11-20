"use client";

import { useId, type SelectHTMLAttributes } from "react";
import { cn } from "@/lib/utils";
type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & { label?: string; error?: string };
export function Select({ className, error, id, label, required, "aria-describedby": describedBy, ...props }: SelectProps) {
  const generatedId = useId(); const fieldId = id ?? generatedId;
  return <div className="torch-field-group">
    {label ? <label className="torch-field-label" htmlFor={fieldId}>{label}{required && !label.endsWith("*") ? " *" : ""}</label> : null}
    <div className="torch-field-wrap">
      <select {...props} aria-invalid={Boolean(error)} aria-describedby={[describedBy, error && `${fieldId}-error`].filter(Boolean).join(" ") || undefined} className={cn("torch-field torch-select", className)} id={fieldId} required={required}/>
      <svg className="torch-select-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true"><path d="m6 9 6 6 6-6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
    </div>
    {error ? <p className="torch-field-error" id={`${fieldId}-error`}>{error}</p> : null}
  </div>;
}
