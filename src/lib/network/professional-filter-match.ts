import { mergeSavedSkills } from "@/lib/profile/skills";
import { NETWORK_FILTER_GROUPS, filterValues, type NetworkDirectoryFilters } from "@/lib/network/filters";
import type { Tables } from "@/types/database";

export function matchesProfessionalFilters(details: Tables<"professional_profiles"> | undefined, filters: NetworkDirectoryFilters, structuredEnabled: boolean) {
  if (!details) return false;
  if (filters.availability && details.availability !== filters.availability) return false;
  if (filters.experience) {
    const years = details.years_experience;
    if (years === null || years === undefined) return false;
    const [min, max] = filters.experience === "10+" ? [10, Infinity] : filters.experience.split("-").map(Number);
    if (years < min || years > max) return false;
  }
  const declarations = mergeSavedSkills(structuredEnabled ? details.skill_declarations : [], details);
  return NETWORK_FILTER_GROUPS.every((group) => {
    const selected = filterValues(filters[group.key]);
    if (!selected.length) return true;
    if (group.key === "role") return structuredEnabled && selected.some((value) => details.professional_roles?.includes(value));
    // V23 search matches either declaration without rewriting profile qualifications.
    return selected.some((value) => declarations.some((item) => item.group === group.skillGroup && item.value === value && (item.skill || item.certification)));
  });
}
