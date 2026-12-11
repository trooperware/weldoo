import { featureEnabled } from "@/lib/features";
import { profileSectionsEnabled } from "@/lib/profile/sections";
import { profileEducationColumns } from "@/lib/profile/education";
import { profileExperienceColumns } from "@/lib/profile/experience";
import { profileStatusColumns } from "@/lib/profile/status";
import type { SkillDeclaration, SkillGroup } from "@/lib/constants/profile-skills";

export function changeSkillDeclaration(items: SkillDeclaration[], group: SkillGroup, value: string, key: "skill" | "certification", checked: boolean) {
  const current = items.find((item) => item.group === group && item.value === value) ?? { group, value, skill: false, certification: false };
  const updated = { ...current, [key]: checked };
  if (key === "certification" && checked) updated.skill = true;
  if (key === "skill" && !checked) updated.certification = false;
  return [...items.filter((item) => !(item.group === group && item.value === value)), ...(updated.skill || updated.certification ? [updated] : [])];
}

export function professionalSkillsEnabled() {
  return featureEnabled("PROFILE_SKILLS_V21");
}

export const PROFESSIONAL_DETAILS_COLUMNS = "profile_id, years_experience, availability, welding_processes, materials, positions, certifications, work_preferences, travel_availability";
export function professionalDetailsColumns() {
  return profileEducationColumns(profileExperienceColumns(profileStatusColumns(PROFESSIONAL_DETAILS_COLUMNS))) + (profileSectionsEnabled() ? ", company_name, products" : "") + (professionalSkillsEnabled() || profileSectionsEnabled() ? ", professional_roles, skill_declarations" : "");
}

// Old values survive exactly, including non-catalogue values and role-like positions.
// Reading an old profile never rewrites it or infers a certificate.
export function mergeSavedSkills(
  declarations: SkillDeclaration[] | null | undefined,
  legacy: { welding_processes?: string[]; materials?: string[]; positions?: string[] },
) {
  const result = (declarations ?? []).map((item) => ({ ...item }));
  for (const [group, values] of [
    ["welding_process", legacy.welding_processes], ["material", legacy.materials], ["welding_position", legacy.positions],
  ] as const) {
    for (const value of values ?? []) {
      const existing = result.find((item) => item.group === group && item.value === value);
      if (existing) existing.skill = true;
      else result.push({ group, value, skill: true, certification: false });
    }
  }
  return result;
}

export function legacySkillArrays(declarations: SkillDeclaration[]) {
  const values = (group: SkillDeclaration["group"]) => declarations.filter((item) => item.group === group && item.skill).map((item) => item.value);
  return { weldingProcesses: values("welding_process"), materials: values("material"), positions: values("welding_position") };
}
