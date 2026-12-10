"use client";

import { FilterSheet } from "@/components/ui/filter-sheet";
import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";

export function CalendarFilterPopover({ label, caption, active, icon, date, reset, mobile, disabled, pending, resultCount, children }: {
  label: string;
  caption: string;
  active: boolean;
  icon: ReactNode;
  date?: boolean;
  reset: () => void;
  mobile: boolean;
  disabled: boolean;
  pending: boolean;
  resultCount?: number;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const id = useId();

  // A selected city or country can move the following trigger close to the right edge.
  useLayoutEffect(() => {
    const menu = panel.current;
    const button = trigger.current;
    if (!open || mobile || !menu || !button) return;
    const fit = () => {
      const left = button.getBoundingClientRect().left;
      const room = document.documentElement.clientWidth - left - 12;
      menu.style.left = Math.min(0, room - menu.offsetWidth) + "px";
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [open, mobile, caption]);

  useEffect(() => {
    if (!open || mobile) return;
    function outside(event: Event) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
    };
  }, [open, mobile]);

  return <div ref={root} className="calendar-filter" onKeyDown={event => {
    if (open && event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
      trigger.current?.focus();
    }
  }}>
    <button ref={trigger} type="button" disabled={disabled} aria-haspopup={mobile ? "dialog" : undefined} className={date ? "calendar-date-trigger" : "calendar-filter-trigger"}
      data-active={(date ? active : open || active) || undefined} aria-label={caption === label || caption.startsWith(label + " (") ? caption : label + ", " + caption}
      aria-expanded={open} aria-controls={open && !mobile ? id : undefined} onClick={() => setOpen(!open)}>
      {date && icon}<span className="calendar-filter-caption">{caption}</span>{date && active && <span className="calendar-date-badge" aria-hidden="true">✓</span>}{!date && icon}
    </button>
    {open && mobile && <FilterSheet open title={label} onClose={() => setOpen(false)}
      pending={pending} resultCount={resultCount} reset={<button type="button" disabled={pending} onClick={reset}>Reset</button>}>
      <div className="event-filter-sheet">{children}</div>
    </FilterSheet>}
    {open && !mobile && <div id={id} ref={panel} className={date ? "calendar-date-panel" : "calendar-options-panel"}>
      {date && <p>Date range</p>}
      {children}
      {!date && <div className="calendar-filter-footer"><button type="button" onClick={() => { reset(); setOpen(false); trigger.current?.focus(); }}>Clear</button></div>}
    </div>}
  </div>;
}
