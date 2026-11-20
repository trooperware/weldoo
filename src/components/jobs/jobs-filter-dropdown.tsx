"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { FilterSheet as TorchFilterSheet } from "@/components/ui/filter-sheet";

const mobileQuery = "(max-width: 760px)";
function subscribeMobile(listener:()=>void) { const query=window.matchMedia(mobileQuery); query.addEventListener("change",listener); return ()=>query.removeEventListener("change",listener); }
function mobileSnapshot() { return window.matchMedia(mobileQuery).matches; }

function FilterSheet({label,options,description,clearHref,onClose,resultCount}:{label:string;options:FilterDropdownOption[];description?:string;clearHref?:string;resultCount?:number;onClose:()=>void}) {
  return <TorchFilterSheet resultCount={resultCount} title={label} open onClose={onClose} reset={clearHref ? <Link href={clearHref} scroll={false}>Reset</Link> : undefined}>
    {description ? <p className="mb-torch-12 text-size-ui text-torch-muted">{description}</p> : null}
    <div role="group" aria-label={label}>{options.map(option => <Link key={option.label} href={option.href} scroll={false} role="checkbox" aria-checked={option.active} className={option.active ? "font-semibold text-torch-indigo" : "text-torch-ink"}><span aria-hidden="true" className={`flex shrink-0 items-center justify-center border ${option.active ? "border-torch-indigo bg-torch-indigo text-white" : "border-torch-border text-transparent"}`}><CheckIcon/></span>{option.label}</Link>)}</div>
  </TorchFilterSheet>;
}

function CheckIcon({ className = "h-3 w-3" }: { className?: string }) {
  return (
    <svg aria-hidden="true" className={className} fill="none" viewBox="0 0 24 24">
      <polyline points="20 6 9 17 4 12" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
    </svg>
  );
}

function ChevronDownIcon({ className = "h-3 w-3" }: { className?: string }) {
  return (
    <svg aria-hidden="true" className={className} fill="none" viewBox="0 0 24 24">
      <path d="M6 9l6 6 6-6" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
    </svg>
  );
}

export type FilterDropdownOption = {
  active: boolean;
  href: string;
  label: string;
};

export function FilterDropdown({
  activeCount = 0,
  resultCount,
  align = "left",
  clearHref,
  description,
  label,
  options,
}: {
  activeCount?: number;
  resultCount?: number;
  align?: "left" | "right";
  clearHref?: string;
  description?: string;
  label: string;
  options: FilterDropdownOption[];
}) {
  const active = activeCount > 0;
  const mobile = useSyncExternalStore(subscribeMobile, mobileSnapshot, () => false);
  const [open,setOpen] = useState(false);
  if (mobile) return <>
    <button type="button" className={`torch-filter-chip inline-flex shrink-0 items-center gap-torch-6 whitespace-nowrap rounded-full border-[1.5px] px-torch-12 text-size-ui font-semibold transition hover:border-[var(--torch-border-focus)] hover:text-weldoo-indigo ${active||open?"border-weldoo-indigo bg-weldoo-indigo/[0.08] font-semibold text-weldoo-indigo":"border-weldoo-border-light bg-white text-weldoo-ink"}`} aria-haspopup="dialog" aria-expanded={open} onClick={()=>setOpen(true)}>{label}{activeCount?<span className="rounded-full bg-weldoo-indigo px-torch-6 text-size-badge text-white">{activeCount}</span>:null}<ChevronDownIcon/></button>
    {open?<FilterSheet resultCount={resultCount} label={label} options={options} description={description} clearHref={clearHref} onClose={()=>setOpen(false)}/>:null}
  </>;


  return (
    <details data-weldoo-popover className="group relative torch-mobile:static">
      <summary aria-haspopup="menu"
        className={[
          "inline-flex h-8 cursor-pointer list-none items-center gap-torch-6 rounded-full border-[1.5px] bg-white px-torch-12 text-size-meta font-medium tracking-[-0.01em] shadow-weldoo-sm transition marker:content-none",
          active
            ? "border-weldoo-indigo bg-weldoo-indigo/[0.08] font-semibold text-weldoo-indigo"
            : "border-weldoo-border-light text-weldoo-ink hover:border-[var(--torch-border-focus)] hover:text-weldoo-indigo",
        ].join(" ")}
      >
        {label}
        {activeCount ? (
          <span className="ml-torch-2 inline-flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-weldoo-indigo px-torch-4 text-size-badge font-bold leading-none text-white">
            {activeCount}
          </span>
        ) : null}
        <ChevronDownIcon />
      </summary>
      <div
        className={[
          "absolute top-full mt-torch-6 z-torch-raised max-h-[min(50dvh,calc(100dvh-var(--layout-shell-header-height)-220px))] max-w-[min(300px,calc(100vw-32px))] overflow-y-auto torch-mobile:fixed torch-mobile:left-4 torch-mobile:right-4 torch-mobile:top-[calc(var(--layout-shell-header-height)+140px)] min-w-[180px] rounded-weldoo-md border-[1.5px] border-weldoo-border-light bg-white py-torch-8 shadow-weldoo-lg",
          align === "right" ? "right-0" : "left-0",
        ].join(" ")}
        role="menu"
      >
        {description ? <p className="px-torch-16 py-torch-8 text-xs leading-torch-1-4 text-weldoo-muted">{description}</p> : null}
        {options.map((option) => (
          <Link
            className={[
              "flex min-h-11 items-center gap-torch-10 px-torch-16 py-torch-10 text-size-meta text-weldoo-ink transition hover:bg-weldoo-bg-strong",
              option.active ? "font-semibold text-weldoo-indigo" : "font-normal",
            ].join(" ")}
            href={option.href}
            role="menuitemcheckbox"
            aria-checked={option.active}
            scroll={false}
            key={option.label}
          >
            <span
              className={[
                "flex h-4 w-4 shrink-0 items-center justify-center rounded-torch-xs border-[1.5px]",
                option.active
                  ? "border-weldoo-indigo bg-weldoo-indigo text-white"
                  : "border-weldoo-border-light text-transparent",
              ].join(" ")}
            >
              <CheckIcon />
            </span>
            {option.label}
          </Link>
        ))}
        {clearHref ? (
          <>
            <div className="my-torch-6 h-px bg-weldoo-border-light" />
            <Link
              className="block px-torch-16 py-torch-8 text-xs font-medium text-weldoo-muted transition hover:text-weldoo-indigo"
              href={clearHref}
              role="menuitem"
            >
              Clear
            </Link>
          </>
        ) : null}
      </div>
    </details>
  );
}

