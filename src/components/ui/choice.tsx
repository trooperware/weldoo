import type { InputHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

type ChoiceProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "size"> & {
  label: ReactNode;
  sheet?: boolean;
};
function Choice({ label, sheet, className, type, ...props }: ChoiceProps & { type: "checkbox" | "radio" }) {
  return <label className={cn("torch-choice", sheet && "torch-choice-sheet", className)}>
    <input {...props} type={type}/><span>{label}</span>
  </label>;
}
export function Checkbox(props: ChoiceProps) { return <Choice {...props} type="checkbox"/>; }
export function Radio(props: ChoiceProps) { return <Choice {...props} type="radio"/>; }

type ToggleProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "size"> & { label: ReactNode; description?: ReactNode };
export function Toggle({ label, description, className, ...props }: ToggleProps) {
  return <label className={cn("torch-toggle-row", className)}>
    <span><span className="torch-toggle-label">{label}</span>{description ? <span className="torch-toggle-description">{description}</span> : null}</span>
    <input {...props} type="checkbox" role="switch" className="torch-toggle"/>
  </label>;
}
