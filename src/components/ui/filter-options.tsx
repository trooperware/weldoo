"use client";
import type { ReactNode } from "react";
import { useState } from "react";
import { FeedDialog } from "@/components/feed/feed-dialog";
import { FilterChip } from "./filter-chip";
import { FilterSheet } from "./filter-sheet";
import { useMobile } from "./use-mobile";

export function FilterOptions({label, count, children, reset, resultCount, pending, disabled}: {
  label: string; count: number; children: ReactNode; reset?: () => void; resultCount?: number; pending?: boolean; disabled?: boolean;
}) {
  const mobile = useMobile();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const resetButton = reset && <button type="button" disabled={pending} onClick={reset}>Reset</button>;
  return <>
    <FilterChip disabled={disabled} active={open || count > 0} count={count} aria-label={label} aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)}>{label}</FilterChip>
    {open && (mobile
      ? <FilterSheet open title={label} onClose={close} reset={resetButton} pending={pending} resultCount={resultCount}>{children}</FilterSheet>
      : <FeedDialog open title={label} onOpenChange={value => { if (!value) close(); }} bodyClassName="torch-advanced-group" footer={<div className="flex w-full items-center justify-between text-size-ui text-torch-indigo">{resetButton}<button type="button" className="torch-button torch-button-primary" onClick={close}>Show results</button></div>}>{children}</FeedDialog>)}
  </>;
}
