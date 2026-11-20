"use client";

import { useState } from "react";
import { Select } from "@/components/ui";
import { BUSINESS_TYPES, type OrganisationStatus } from "@/lib/constants/organisation-profile";

export function OrganisationDetailsEditor({ businessTypes = [], currentStatus = "none", errors }: {
  businessTypes?: string[]; currentStatus?: OrganisationStatus; errors?: Partial<Record<string, string>>;
}) {
  const [selected, setSelected] = useState(businessTypes);
  return (
    <section className="scroll-mt-32 space-y-torch-16" id="organisation-details">
      <Select defaultValue={currentStatus} error={errors?.currentStatus} id="currentStatus" label="Current status" name="currentStatus">
        <option value="none">No status</option>
        <option value="hiring">Hiring</option>
      </Select>
      <p className="text-xs leading-torch-1-4 text-weldoo-muted">Hiring is a profile status. Manage job posts separately.</p>
      <fieldset className="min-w-0" aria-describedby={errors?.businessTypes ? "businessTypes-error" : "businessTypes-help"}>
        <legend className="text-sm font-semibold text-weldoo-ink">Type of business</legend>
        <input name="businessTypes" type="hidden" value={JSON.stringify(selected)} />
        <p className="mt-torch-4 text-xs leading-torch-1-4 text-weldoo-muted" id="businessTypes-help">Choose all that apply to your organisation.</p>
        <div className="mt-torch-12 flex flex-wrap gap-torch-8">
          {BUSINESS_TYPES.map((item) => <label key={item.value} className={`inline-flex max-w-full cursor-pointer items-center gap-torch-8 rounded-full border px-torch-14 py-torch-8 text-size-meta font-semibold transition ${selected.includes(item.value) ? "border-weldoo-indigo/30 bg-weldoo-indigo/10 text-weldoo-indigo" : "border-weldoo-border-light bg-white text-weldoo-slate hover:border-weldoo-indigo/40"}`}>
            <input className="shrink-0 accent-weldoo-indigo" type="checkbox" checked={selected.includes(item.value)} onChange={(event) => setSelected(event.target.checked ? [...selected, item.value] : selected.filter((value) => value !== item.value))} />
            <span className="min-w-0 [overflow-wrap:anywhere]">{item.label}</span>
          </label>)}
        </div>
        {errors?.businessTypes ? <p className="mt-torch-8 text-xs text-red-600" id="businessTypes-error" role="alert">{errors.businessTypes}</p> : null}
      </fieldset>
    </section>
  );
}
