"use client";

import { useId, useState } from "react";
import { FilterSheet } from "@/components/ui/filter-sheet";
import { useMobile } from "@/components/ui/use-mobile";
import { Checkbox } from "@/components/ui/choice";
import { FeedDialog } from "@/components/feed/feed-dialog";
import { NETWORK_ALL_FILTER_GROUPS, NETWORK_FILTER_LIMIT, activeNetworkFilterCount, filterOptions, filterValues, type NetworkDirectoryFilters, type NetworkFilterKey } from "@/lib/network/filters";

export function NetworkFilterDialog({ filters, structuredSkillsEnabled, businessTypesEnabled=false, onApply, onPreview, resultCount, pending = false }: {
  filters: NetworkDirectoryFilters;
  resultCount?: number;
  pending?: boolean;
  structuredSkillsEnabled: boolean;
  businessTypesEnabled?: boolean;
  onApply: (filters: NetworkDirectoryFilters) => void;
  onPreview?: (filters: NetworkDirectoryFilters) => void;
}) {
  const mobile = useMobile();
  const formId = useId();
  const [draft, setDraft] = useState(filters);
  const [error, setError] = useState<string | null>(null);
  function update(next:NetworkDirectoryFilters){setDraft(next);if(mobile)onPreview?.(next);}
  function select(key: NetworkFilterKey, value: string, checked: boolean) {
    const selected = filterValues(draft[key]);
    if (checked && !selected.includes(value) && selected.length >= NETWORK_FILTER_LIMIT) {
      setError(`Select up to ${NETWORK_FILTER_LIMIT} values per category.`); return;
    }
    setError(null);
    update({ ...draft, [key]: checked ? [...new Set([...selected, value])] : selected.filter((item) => item !== value) });
  }
  const content = (
    <form id={formId} onSubmit={(event) => { event.preventDefault(); onApply(draft); }}>
      {error ? <p className="px-torch-20 pt-torch-12 text-sm text-red-600" role="alert">{error}</p> : null}
      {NETWORK_ALL_FILTER_GROUPS.map((group) => {
        const selected = filterValues(draft[group.key]);
        const enabled = (group.key === "businessType" ? businessTypesEnabled && !draft.role?.length : group.key === "role" ? structuredSkillsEnabled && !draft.businessType?.length : !group.structuredOnly || structuredSkillsEnabled);
        const available = group.key === "businessType" ? businessTypesEnabled : !group.structuredOnly || structuredSkillsEnabled;
        const options = filterOptions(group.key);
        return <section className="torch-advanced-group" key={group.key}>
          <h3 className="mb-torch-10 flex flex-wrap items-center gap-torch-8 text-size-body font-bold text-weldoo-ink">{group.label.charAt(0)+group.label.slice(1).toLowerCase()}{selected.length ? <span aria-label={`${selected.length} selected`} className="rounded-full bg-weldoo-indigo px-torch-8 py-torch-2 text-size-badge font-bold text-white">{selected.length}</span> : null}{!available ? <span className="text-xs font-normal text-weldoo-muted">Not available yet</span> : null}</h3>
          <fieldset className="min-w-0 disabled:opacity-40" disabled={!enabled}>
            <legend className="sr-only">{group.label}</legend>
            <div className="grid gap-x-torch-12 torch-wide:grid-cols-2">
              {options.map(({ value, label }) => <Checkbox key={value} sheet label={label} checked={selected.includes(value)} onChange={event => select(group.key, value, event.target.checked)}/>) }
            </div>
          </fieldset>
        </section>;
      })}
    </form>
  );
  if (mobile) return <FilterSheet pending={pending} title="Advanced filter" open onClose={()=>onApply(draft)} resultCount={resultCount} reset={<button type="button" onClick={()=>{update({query:filters.query,type:filters.type});setError(null);}}>Reset</button>}>{content}</FilterSheet>;
  return <FeedDialog
    bodyClassName="p-0"
    footer={<div className="flex w-full items-center justify-between gap-torch-8">
      <button className="m-torch-8 rounded-full text-size-meta font-semibold text-weldoo-muted transition-colors hover:text-weldoo-ink" onClick={() => { update({ query: filters.query, type: filters.type });setError(null); }} type="button">Clear all filters</button>
      <button className="m-torch-8 h-torch-button rounded-full bg-torch-gradient-indigo px-torch-20 text-size-ui leading-torch-1-4 font-semibold text-white shadow-torch-cta transition hover:brightness-[1.08] hover:shadow-torch-md" form={formId} type="submit">Apply ({activeNetworkFilterCount(draft)} active)</button>
    </div>}
    onOpenChange={(open) => { if (!open) onApply(draft); }}
    open size="wide" title="Advanced filter"
  >
    {content}
  </FeedDialog>;
}
