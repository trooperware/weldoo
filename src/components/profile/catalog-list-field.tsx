"use client";

import { useState } from "react";

export function CatalogListField({ name, label, values, suggestions, error, labels, allowCustom = true }: {
  name: string; label: string; values?: string[] | null; suggestions: readonly string[]; error?: string; labels?: Record<string,string>; allowCustom?: boolean;
}) {
  const [selected, setSelected] = useState(values ?? []);
  const [custom, setCustom] = useState("");
  const options = [...new Set([...suggestions, ...selected])];
  return (
    <fieldset className="min-w-0 rounded-xl border border-weldoo-border-light p-torch-16" aria-describedby={error ? `${name}-error` : undefined}>
      <legend className="px-torch-4 text-sm font-semibold text-weldoo-ink">{label}</legend>
      <input name={name} type="hidden" value={JSON.stringify(selected)} />
      <div className="max-h-48 space-y-torch-8 overflow-y-auto">
        {options.map((value) => <label key={value} className="flex min-h-11 items-start gap-torch-8 py-torch-8 text-sm text-weldoo-slate [overflow-wrap:anywhere]">
          <input className="mt-torch-4 shrink-0 accent-weldoo-indigo" type="checkbox" checked={selected.includes(value)} onChange={(e) => setSelected(e.target.checked ? [...selected, value] : selected.filter((item) => item !== value))} />{labels?.[value] ?? value}
        </label>)}
      </div>
      {allowCustom ? <div className="mt-torch-12 flex gap-torch-8">
        <input aria-label={`Other ${label.toLowerCase()}`} className="min-w-0 flex-1 rounded-lg border border-weldoo-border-light bg-weldoo-bg px-torch-8 py-torch-8 text-sm" value={custom} onChange={(e) => setCustom(e.target.value)} maxLength={120} />
        <button type="button" className="rounded-full border border-weldoo-border-light px-torch-12 text-xs font-semibold text-weldoo-indigo" onClick={() => { const value = custom.trim(); if (value && !selected.includes(value)) setSelected([...selected, value]); setCustom(""); }}>Add</button>
      </div> : null}
      {error ? <p id={`${name}-error`} role="alert" className="mt-torch-8 text-xs text-red-600">{error}</p> : null}
    </fieldset>
  );
}
