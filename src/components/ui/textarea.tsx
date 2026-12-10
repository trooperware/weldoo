"use client";

import { useId, useState, type TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & { label?: string; error?: string; helper?: string; variant?: "field" | "composer" };
export function Textarea({ className, error, id, label, helper, variant = "field", required, maxLength, value, defaultValue, onChange, "aria-describedby": describedBy, ...props }: TextareaProps) {
  const generatedId = useId(); const fieldId = id ?? generatedId;
  const [length, setLength] = useState(String(defaultValue ?? "").length);
  const count = value === undefined ? length : String(value).length;
  const nearLimit = maxLength !== undefined && count >= maxLength * 0.9;
  return <div className="torch-field-group">
    {label ? <label className="torch-field-label" htmlFor={fieldId}>{label}{required && !label.endsWith("*") ? " *" : ""}</label> : null}
    <textarea {...props} aria-invalid={Boolean(error)} aria-describedby={[describedBy, error && `${fieldId}-error`, helper && `${fieldId}-helper`].filter(Boolean).join(" ") || undefined} className={cn("torch-field torch-textarea", variant === "composer" && "torch-textarea-composer", className)} id={fieldId} required={required} maxLength={maxLength} value={value} defaultValue={defaultValue} onChange={event => { setLength(event.target.value.length); onChange?.(event); }} />
    {error ? <p className="torch-field-error" id={`${fieldId}-error`}>{error}</p> : null}
    {helper || nearLimit ? <div className="torch-field-help"><span id={`${fieldId}-helper`}>{helper}</span>{nearLimit ? <span>{count} / {maxLength}</span> : null}</div> : null}
  </div>;
}
