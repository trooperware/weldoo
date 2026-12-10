"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";

export function CalendarFilterPopover({ label, caption, active, icon, date, reset, children }: {
  label: string;
  caption: string;
  active: boolean;
  icon: ReactNode;
  date?: boolean;
  reset: () => void;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    function outside(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);

  return <div ref={root} className="calendar-filter" onBlur={event => {
    if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
  }} onKeyDown={event => {
    if (open && event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
      trigger.current?.focus();
    }
  }}>
    <button ref={trigger} type="button" className={date ? "calendar-date-trigger" : "calendar-filter-trigger"}
      data-active={(date ? active : open || active) || undefined} aria-label={caption === label ? label : label + ", " + caption}
      aria-expanded={open} aria-controls={open ? id : undefined} onClick={() => setOpen(!open)}>
      {date && icon}<span className="calendar-filter-caption">{caption}</span>{date && active && <span className="calendar-date-badge" aria-hidden="true">✓</span>}{!date && icon}
    </button>
    {open && <div id={id} className={date ? "calendar-date-panel" : "calendar-options-panel"}>
      {date && <p>Date range</p>}
      {children}
      {!date && <div className="calendar-filter-footer"><button type="button" onClick={reset}>Clear</button></div>}
    </div>}
  </div>;
}
