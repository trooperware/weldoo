import type { ComponentPropsWithRef } from "react";
import { cn } from "@/lib/utils";
export function SearchField({ className, "aria-label": label = "Search", ...props }: ComponentPropsWithRef<'input'>) {
  return <div className="torch-search-wrap">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" strokeWidth="2"/><path d="m16 16 4 4" strokeWidth="2" strokeLinecap="round"/></svg>
    <input {...props} aria-label={label} type="search" className={cn("torch-search", className)}/>
  </div>;
}
