"use client";
import { MobileCreateLink } from "@/components/ui/mobile-controls";
import { DateRange } from "@/components/ui/date-range";

import Link from "next/link";
import { FilterSheet } from "@/components/ui/filter-sheet";
import { useRouter } from "next/navigation";
import { useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore, useTransition, type KeyboardEvent, type ReactNode } from "react";
import { countryLabel, languageLabel, eventCreateHref, eventDiscoveryHref, isDate, type EventDiscoveryFilters, type EventSelection } from "@/lib/events/filters";

const mobileQuery="(max-width:760px)";
const subscribeMobile=(listener:()=>void)=>{const query=window.matchMedia(mobileQuery);query.addEventListener('change',listener);return()=>query.removeEventListener('change',listener);};
const mobileSnapshot=()=>window.matchMedia(mobileQuery).matches;
const desktopSnapshot=()=>false;
type Panel = "mode" | "date" | "country" | "city" | "language";
type Option = { value: string; label: string };
const labels: Record<Panel, string> = { mode: "Type", date: "Date", country: "Country", city: "City", language: "Language" };
const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-weldoo-indigo";

function Icon({ kind, className = "h-3.5 w-3.5" }: { kind: "calendar" | "grid" | "search" | "chevron" | "close"; className?: string }) {
  return <svg aria-hidden="true" className={`${className} shrink-0`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    {kind === "calendar" ? <><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M3 10h18M8 2v4m8-4v4"/></> : kind === "grid" ? <><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></> : kind === "search" ? <><circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/></> : kind === "chevron" ? <path d="m6 9 6 6 6-6"/> : <path d="m6 6 12 12M18 6 6 18"/>}
  </svg>;
}

function normalized(selection: EventSelection): EventSelection {
  const filters = Object.fromEntries(Object.entries(selection.filters).map(([key, value]) => [key, value?.trim() || undefined])) as EventDiscoveryFilters;
  return { ...selection, filters, invalid: false };
}
function dateError(filters: EventDiscoveryFilters) {
  if (filters.from && !isDate(filters.from) || filters.to && !isDate(filters.to)) return "Use a valid date between 1900 and 2100.";
  return filters.from && filters.to && filters.from > filters.to ? "From must be on or before To." : null;
}

export function EventsFilters({ selection, countries, cities, languages, canManage = false,discoveryEnabled=true,resultCount }: {
  resultCount?: number; selection: EventSelection; countries: string[]; cities: string[]; languages: string[]; canManage?: boolean;discoveryEnabled?:boolean;
}) {
  const router = useRouter();
  const mobile=useSyncExternalStore(subscribeMobile,mobileSnapshot,desktopSnapshot);

  const id = useId();
  const [draft, setDraft] = useState(selection);
  const [open, setOpen] = useState<Panel | null>(null);
  const [pending, startTransition] = useTransition();
  const latest = useRef(selection), committed = useRef(eventDiscoveryHref(selection)), requested = useRef<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const triggers = useRef<Partial<Record<Panel, HTMLButtonElement | null>>>({});

  function cancelSearch() { if (timer.current) clearTimeout(timer.current); timer.current = null; }
  useEffect(() => {
    const href = eventDiscoveryHref(selection);
    committed.current = href;
    // An older response must not overwrite text typed while it was loading.
    if (requested.current && requested.current !== href) return;
    requested.current = null;
    latest.current = selection;
    // The server URL is authoritative after navigation, including Back/Forward.
    setDraft(selection);
  }, [selection]);
  useEffect(() => {
    const back = () => { requested.current = null; if (timer.current) clearTimeout(timer.current); timer.current = null; };
    const followLink = (event: MouseEvent) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !(event.target instanceof Element)) return;
      const link = event.target.closest<HTMLAnchorElement>("a[href]");
      if (link && (!formRef.current?.contains(link) || new URL(link.href).pathname !== "/events")) back();
    };
    window.addEventListener("popstate", back);
    document.addEventListener("click", followLink, true);
    return () => { window.removeEventListener("popstate", back); document.removeEventListener("click", followLink, true); if (timer.current) clearTimeout(timer.current); };
  }, []);
  useLayoutEffect(() => {
    if (!open) return;
    const fit = () => {
      const panel = panelRef.current, trigger = triggers.current[open];
      if (!panel || !trigger) return;
      const left = trigger.getBoundingClientRect().left;
      const shift = Math.max(16 - left, Math.min(0, window.innerWidth - 16 - left - panel.offsetWidth));
      panel.style.setProperty("--event-filter-shift", `${shift}px`);
      const top = Math.max(16, (document.querySelector("header")?.getBoundingClientRect().bottom ?? 93) + 8);
      panel.style.setProperty("--event-filter-top", `${top}px`);
      panel.style.setProperty("--event-filter-height", `${Math.max(120, window.innerHeight - top - 86)}px`);
    };
    fit(); window.addEventListener("resize", fit);
    window.addEventListener("scroll", fit, { passive: true });
    return () => { window.removeEventListener("resize", fit); window.removeEventListener("scroll", fit); };
  }, [open,mobile]);
  useEffect(() => {
    if (!open) return;
    if (mobile) return;
    const dismiss = (event: PointerEvent | FocusEvent) => {
      if (event.target instanceof Node && !panelRef.current?.contains(event.target) && !triggers.current[open]?.contains(event.target)) setOpen(null);
    };
    const frame = requestAnimationFrame(() => {
      const panel = panelRef.current;
      (panel?.querySelector<HTMLElement>('[data-autofocus]') ?? panel?.querySelector<HTMLElement>('[data-event-option][aria-pressed="true"]') ?? panel?.querySelector<HTMLElement>('[data-event-option]') ?? panel?.querySelector<HTMLElement>('input'))?.focus();
    });
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    return () => { cancelAnimationFrame(frame); document.removeEventListener("pointerdown", dismiss); document.removeEventListener("focusin", dismiss); };
  }, [open,mobile]);

  function navigate(next: EventSelection, replace = false) {
    cancelSearch();
    const value = normalized(next), href = eventDiscoveryHref(value);
    latest.current = value; setDraft(value); requested.current = href;
    if (dateError(value.filters)) return;
    if (href === committed.current) { requested.current = null; return; }
    startTransition(() => { if (replace) router.replace(href, { scroll: false }); else router.push(href, { scroll: false }); });
  }
  function change(patch: Partial<EventDiscoveryFilters>, delayed = false) {
    const next = { ...latest.current, page: 1, filters: { ...latest.current.filters, ...patch } };
    latest.current = next; setDraft(next);
    if (!delayed) { navigate(next); return; }
    cancelSearch(); requested.current = eventDiscoveryHref(normalized(next));
    timer.current = setTimeout(() => navigate(latest.current, true), 350);
  }
  function changeDate(key: "from" | "to", value: string) {
    const date = value || undefined;
    if (latest.current.filters[key] !== date) change({ [key]: date });
  }
  function close(returnFocus = true) {
    setOpen(null);
    if (returnFocus && open) triggers.current[open]?.focus({preventScroll:true});
  }
  function toggle(key: Panel) {
    setOpen(open === key ? null : key);
  }
  function keyboard(event: KeyboardEvent<HTMLDivElement>) {
    if(mobile&&event.key==='Tab'){
      const controls=[...(panelRef.current?.querySelectorAll<HTMLElement>('button:not(:disabled),input:not([type=hidden]):not(:disabled)')??[])].filter(node=>node.getClientRects().length>0),first=controls[0],last=controls.at(-1);
      if(first&&last&&(event.shiftKey&&document.activeElement===first||!event.shiftKey&&document.activeElement===last)){event.preventDefault();(event.shiftKey?last:first).focus();return;}
    }

    if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); close(); return; }
    if (event.target instanceof HTMLInputElement || !["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
    const options = [...(panelRef.current?.querySelectorAll<HTMLButtonElement>("[data-event-option]") ?? [])];
    if (!options.length) return;
    event.preventDefault();
    const index = options.indexOf(document.activeElement as HTMLButtonElement);
    options[event.key === "Home" ? 0 : event.key === "End" ? options.length - 1 : (index + (event.key === "ArrowUp" ? -1 : 1) + options.length) % options.length].focus();
  }
  const f = draft.filters;
  const error = dateError(f);
  const options: Record<"mode" | "country" | "city" | "language", Option[]> = {
    mode: [{ value: "", label: "All types" }, { value: "in_person", label: "In person" }, { value: "virtual", label: "Virtual" }],
    country: [...new Set([...countries, ...(f.country ? [f.country] : [])])].map(value => ({ value, label: countryLabel(value) })).sort((a, b) => a.label.localeCompare(b.label)),
    city: [...new Map([...(f.city ? [f.city] : []), ...cities].map(value => [value.toLocaleLowerCase(), value])).values()].sort().map(value => ({ value, label: value })),
    language: [...new Set([...languages, ...(f.language ? [f.language] : [])])].map(value => ({ value, label: languageLabel(value) })).sort((a, b) => a.label.localeCompare(b.label)),
  };
  const buttonLabel = (key: Panel) => key === "mode" ? options.mode.find(option => option.value === f.mode)?.label ?? "Type" : key === "country" && f.country ? countryLabel(f.country) : key === "language" && f.language ? languageLabel(f.language) : key === "city" && f.city ? f.city : labels[key];
  const isActive = (key: Panel) => key === "date" ? Boolean(f.from || f.to) : key === "city" ? Boolean(f.city || f.location) : Boolean(f[key]);
  const selected = (key: Exclude<Panel, "date">, value: string) => key === "city" ? (f.city ?? "").toLocaleLowerCase() === value.toLocaleLowerCase() : (f[key] ?? "") === value;
  const choose = (key: Exclude<Panel, "date">, value: string) => { change({ [key]: value || undefined }); if (!mobile) close(); };
  function popover(key: Panel, children: ReactNode) {
    if(open!==key)return null;
    if (mobile) return <FilterSheet title={labels[key]} open onClose={() => close()} resultCount={resultCount} pending={pending} reset={<button type="button" onClick={() => key === "date" ? change({from:undefined,to:undefined}) : choose(key, "")}>Reset</button>}><div ref={panelRef} id={`${id}-${key}`}>{children}</div></FilterSheet>;
    return <div ref={panelRef} id={`${id}-${key}`} role="dialog" aria-label={`${labels[key]} filter`} onKeyDown={keyboard} className="absolute left-[var(--event-filter-shift,0px)] top-[calc(100%+8px)] z-torch-dropdown w-[260px] rounded-xl border-[1.5px] border-weldoo-border-light bg-white py-torch-8 shadow-weldoo-lg">{children}</div>;
  }
  function optionList(key: Exclude<Panel, "date">) {
    return <>
      <div role="group" aria-label={`${labels[key]} options`} className="max-h-[280px] overflow-y-auto">
        {options[key].map(option => <button data-event-option aria-pressed={selected(key, option.value)} className={`flex min-h-11 w-full items-center gap-torch-10 px-torch-16 py-torch-8 text-left text-size-meta hover:bg-weldoo-bg-strong focus-visible:bg-weldoo-bg-strong focus-visible:outline-none ${selected(key, option.value) ? "font-semibold text-weldoo-indigo" : "text-weldoo-ink"}`} key={option.value} onClick={() => choose(key, option.value)} type="button">
          <span aria-hidden="true" className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border-[1.5px] ${selected(key, option.value) ? "border-weldoo-indigo bg-weldoo-indigo text-white" : "border-weldoo-border"}`}>{selected(key, option.value) ? <svg className="h-2.5 w-2.5" fill="none" stroke="currentColor" strokeWidth="2.8" viewBox="0 0 24 24"><path d="m5 12 4 4L19 6"/></svg> : null}</span>
          <span className="min-w-0 [overflow-wrap:anywhere]">{option.label}</span>
        </button>)}
        {!options[key].length ? <p className="px-torch-16 py-torch-12 text-xs text-weldoo-muted">{key === "city" ? "No matching cities." : "No options available."}</p> : null}
      </div>
      <div className="mt-torch-4 border-t border-weldoo-border-light pt-torch-4"><button aria-label={`Clear ${labels[key].toLowerCase()} filter`} className={`flex min-h-11 w-full items-center px-torch-16 text-xs font-medium text-weldoo-muted hover:text-weldoo-indigo ${focus}`} onClick={() => choose(key, "")} type="button">Clear</button></div>
    </>;
  }

  return <div className="min-w-0 space-y-torch-8 torch-mobile:bg-white">
    <h1 className="sr-only">Events</h1>
    {canManage ? <MobileCreateLink label="Create event" href={eventCreateHref(eventDiscoveryHref(selection))}/> : null}
    <form ref={formRef} action="/events" aria-label="Filter events" method="get" className="torch-events-filter-form min-w-0 flex-wrap items-center gap-torch-8" onSubmit={event => { event.preventDefault(); navigate(latest.current, true); }}>
      <input name="view" type="hidden" value={draft.view}/><input name="month" type="hidden" value={draft.month}/>
      {Object.entries({ mode: f.mode, from: f.from, to: f.to, country: f.country, city: f.city, language: f.language, location: f.location, topic: f.topic }).map(([key, value]) => value ? <input key={key} name={key} type="hidden" value={value}/> : null)}
        <label className={`torch-events-search order-2 flex min-h-11 min-w-[130px] max-w-full flex-1 items-center gap-torch-8 rounded-lg border-[1.5px] bg-white px-torch-12 text-weldoo-muted focus-within:border-weldoo-indigo torch-mobile:order-2 torch-mobile:mx-0 torch-mobile:min-h-0 torch-mobile:h-torch-field-m torch-mobile:mt-0 torch-mobile:flex-none torch-mobile:rounded-xl torch-mobile:border-0 torch-mobile:bg-[var(--torch-bg2)] ${f.query ? "border-weldoo-indigo" : "border-weldoo-border"}`}>
          <Icon kind="search"/><input aria-label="Search events" className="min-h-10 w-full min-w-0 bg-transparent text-size-meta torch-mobile:text-size-lead text-weldoo-ink outline-none" maxLength={120} name="q" onChange={event => change({ query: event.target.value || undefined }, true)} placeholder="Search events…" type="search" value={f.query ?? ""}/>
        </label>
      <div className="torch-events-chips order-1 flex min-w-0 flex-wrap items-center gap-torch-8 torch-mobile:w-full torch-mobile:flex-nowrap torch-mobile:overflow-x-auto torch-mobile:px-0 torch-mobile:pt-0 torch-mobile:pb-0 [scrollbar-width:none]">
        {(["mode", "date", "country", "city", "language"] as const).map(key => <div className="relative max-w-full shrink-0" key={key}>
          <button disabled={!discoveryEnabled&&key!=="mode"} title={!discoveryEnabled&&key!=="mode"?"This event filter is not available yet.":undefined} aria-label={`${labels[key]}${isActive(key) && key !== "date" ? `: ${buttonLabel(key)}` : ""}`} aria-expanded={open === key} aria-controls={open === key ? `${id}-${key}` : undefined} aria-haspopup="dialog" ref={element => { triggers.current[key] = element; }} className={`torch-mobile:h-torch-chip-m torch-mobile:rounded-torch-chip torch-mobile:text-size-ui torch-mobile:font-semibold torch-mobile:shadow-none inline-flex ${key === "date" ? "py-torch-6 leading-torch-1-4" : "h-8"} max-w-full items-center gap-torch-6 rounded-full disabled:cursor-not-allowed disabled:opacity-50 border-[1.5px] px-torch-12 text-size-meta shadow-weldoo-sm transition ${focus} ${isActive(key) || open === key ? "border-weldoo-indigo bg-weldoo-indigo/[0.08] font-semibold text-weldoo-indigo" : "border-weldoo-border-light bg-white font-medium text-weldoo-ink hover:border-[var(--torch-border-focus)] hover:text-weldoo-indigo"}`} onClick={() => toggle(key)} onKeyDown={event => { if (event.key === "ArrowDown" || event.key === "ArrowUp") { event.preventDefault(); setOpen(key); } }} type="button">
            {key === "date" ? <Icon kind="calendar"/> : null}<span className="truncate">{buttonLabel(key)}</span>{key === "date" && isActive(key) ? <span aria-label="Date filter active" className="rounded-full bg-weldoo-indigo/10 px-torch-6 text-size-badge">✓</span> : <Icon kind="chevron" className={`h-3 w-3 transition ${open === key ? "rotate-180" : ""}`}/>}
          </button>
          {key === "date" ? popover(key, <div className="px-torch-16 pb-torch-8">
            <p className="mb-torch-8 text-xs font-semibold text-weldoo-muted">Date range</p>
            <DateRange from={f.from ?? ""} to={f.to ?? ""} onChange={changeDate} onClear={() => change({from: undefined, to: undefined})} error={error || undefined}/>

          </div>) : popover(key, optionList(key))}
        </div>)}

      </div>
      <div className={`torch-events-views order-3 flex max-w-full flex-wrap items-center gap-torch-8 torch-mobile:mx-0 ${canManage ? "torch-mobile:justify-between" : "torch-mobile:justify-end"}`}>
        {canManage ? <Link className={`hidden torch-wide:inline-flex items-center justify-center gap-torch-6 rounded-full bg-weldoo-indigo px-torch-16 py-torch-6 text-size-meta font-semibold text-white hover:brightness-110 ${focus}`} href={eventCreateHref(eventDiscoveryHref(selection))}><span aria-hidden="true">＋</span>Create event</Link> : null}
        <nav aria-label="Events view" className="flex gap-torch-4">
          {([['grid', 'Grid view'], ['calendar', 'Calendar view']] as const).map(([view, label]) => !discoveryEnabled&&view==="calendar"?<button aria-label={label} className="inline-flex h-8 w-8 torch-mobile:h-torch-field-m torch-mobile:w-torch-field-m items-center justify-center rounded-torch-sm torch-mobile:rounded-torch-md border-[1.5px] border-weldoo-border text-weldoo-muted opacity-50" disabled key={view} title="Calendar is not available yet." type="button"><Icon kind="calendar"/></button>:<Link aria-label={label} title={label} aria-current={draft.view === view ? "page" : undefined} className={`inline-flex h-8 w-8 torch-mobile:h-torch-field-m torch-mobile:w-torch-field-m items-center justify-center rounded-torch-sm torch-mobile:rounded-torch-md border-[1.5px] ${focus} ${draft.view === view ? "border-weldoo-indigo bg-weldoo-indigo text-white" : "border-weldoo-border bg-white text-weldoo-muted hover:border-weldoo-indigo"}`} href={eventDiscoveryHref({ ...draft, view, page: 1 })} key={view} prefetch={false} onClick={event => { if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return; event.preventDefault(); close(false); navigate({ ...latest.current, view, page: 1 }); }}><Icon kind={view === "grid" ? "grid" : "calendar"} className="h-4 w-4 torch-mobile:h-5 torch-mobile:w-5"/></Link>)}
        </nav>

      </div>
    </form>

    {error||pending?<p aria-live="polite" className={`text-size-badge leading-torch-1-4 ${error ? "text-red-700" : "text-weldoo-muted"}`}>{error ? error : pending ? "Updating events…" : ""}</p>:null}
  </div>;
}
