"use client";
import { useOptimistic, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Checkbox } from "@/components/ui/choice";
import { FilterOptions } from "@/components/ui/filter-options";

export type FilterDropdownOption = { active: boolean; href: string; label: string };

export function FilterDropdown({activeCount = 0, resultCount, clearHref, description, label, options}: {
  activeCount?: number; resultCount?: number; align?: "left" | "right"; clearHref?: string;
  description?: string; label: string; options: FilterDropdownOption[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [optimistic, showSelection] = useOptimistic(options);
  const navigate = (href: string, label?: string) => startTransition(() => {
    showSelection(options.map(option=>({...option,active:label ? (option.label===label ? !option.active : option.active) : false})));
    router.push(href, {scroll:false});
  });
  return <FilterOptions label={label} count={activeCount} resultCount={resultCount} pending={pending} reset={clearHref ? () => navigate(clearHref) : undefined}>
    {description && <p className="mb-torch-12 text-size-ui text-torch-muted">{description}</p>}
    <fieldset disabled={pending}><legend className="sr-only">{label}</legend>
      {optimistic.map(option => <Checkbox key={option.label} sheet checked={option.active} label={option.label} onChange={() => navigate(option.href,option.label)}/>)}
    </fieldset>
  </FilterOptions>;
}
