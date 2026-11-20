"use client";

import { useId, useState, type InputHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type InputProps = InputHTMLAttributes<HTMLInputElement> & { label?: string; error?: string };
export function Input({ className, error, id, label, type, required, "aria-describedby": describedBy, ...props }: InputProps) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const [visible, setVisible] = useState(false);
  return (
    <div className="torch-field-group">
      {label ? <label className="torch-field-label" htmlFor={fieldId}>{label}{required && !label.endsWith("*") ? " *" : ""}</label> : null}
      <div className="torch-field-wrap">
        <input {...props} aria-invalid={Boolean(error)} aria-describedby={[describedBy, error && `${fieldId}-error`].filter(Boolean).join(" ") || undefined} className={cn("torch-field", type === "password" && "torch-field-password", className)} id={fieldId} required={required} type={type === "password" && visible ? "text" : type} />
        {type === "password" ? <button className="torch-password-toggle" type="button" aria-label={visible ? "Hide password" : "Show password"} aria-pressed={visible} onClick={() => setVisible(!visible)}>{visible ? "Hide" : "Show"}</button> : null}
      </div>
      {error ? <p className="torch-field-error" id={`${fieldId}-error`}>{error}</p> : null}
    </div>
  );
}
