import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";
export function FilterChip({ active, count, className, children, type = "button", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean; count?: number }) {
 return <button {...props} type={type} className={cn('torch-filter-chip',active&&'active',className)}>{children}{count!==undefined&&count>0?<span className="torch-filter-count">{count}</span>:null}<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true"><path d="m6 9 6 6 6-6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg></button>;
}
