"use client";

import { useState } from "react";
import { PROFESSIONAL_ROLES, SKILL_CATALOG, SKILL_GROUPS, suggestedSkillGroups, skillDisplayLabel, type SkillDeclaration, type SkillGroup } from "@/lib/constants/profile-skills";
import { changeSkillDeclaration } from "@/lib/profile/skills";

export function ProfessionalSkillsEditor({ defaultRoles = [], defaultDeclarations = [], errors }: {
  defaultRoles?: string[]; defaultDeclarations?: SkillDeclaration[]; errors?: Record<string, string | undefined>;
}) {
  const [roles, setRoles] = useState(defaultRoles);
  const [declarations, setDeclarations] = useState(defaultDeclarations);
  const suggested = suggestedSkillGroups(roles);
  function toggle(group: SkillGroup, value: string, key: "skill" | "certification", checked: boolean) {
    setDeclarations((items) => changeSkillDeclaration(items, group, value, key, checked));
  }
  return <section id="role-skills" className="scroll-mt-32 space-y-torch-16">
    <h2 className="text-lg font-bold text-weldoo-ink">Role &amp; Skills</h2>
    <fieldset>
      <legend className="mb-torch-12 text-sm font-semibold">Professional roles</legend>
      <div className="flex flex-wrap gap-torch-8">{PROFESSIONAL_ROLES.map((role) => <label key={role.value} className={`inline-flex cursor-pointer items-center gap-torch-8 rounded-full border px-torch-12 py-torch-8 text-xs font-semibold ${roles.includes(role.value) ? "border-weldoo-indigo bg-weldoo-indigo/5 text-weldoo-indigo" : "border-weldoo-border-light text-weldoo-slate"}`}>
        <input type="checkbox" className="accent-weldoo-indigo" checked={roles.includes(role.value)} onChange={(e) => setRoles(e.target.checked ? [...roles, role.value] : roles.filter((value) => value !== role.value))} />{role.label}
      </label>)}</div>
      <p className="mt-torch-12 text-xs leading-torch-1-4 text-weldoo-muted">Select your roles to see related skills. Changing a role keeps your saved skills.</p>
      {errors?.professionalRoles ? <p role="alert" className="text-xs text-red-600">{errors.professionalRoles}</p> : null}
    </fieldset>
    <input type="hidden" name="professionalRoles" value={JSON.stringify(roles)} />
    <input type="hidden" name="skillDeclarations" value={JSON.stringify(declarations)} />
    <p className="text-xs leading-torch-1-4 text-weldoo-muted">Skills and certifications are self-declared. Weldoo has not verified these qualifications. Select up to 24 items per category.</p>
    {errors?.skillDeclarations ? <p role="alert" className="text-xs text-red-600">{errors.skillDeclarations}</p> : null}
    {SKILL_GROUPS.filter((group) => suggested.includes(group)).map((group) => {
      const saved = declarations.filter((item) => item.group === group);
      const catalog = SKILL_CATALOG[group];
      const options = [...new Set([...catalog.values, ...saved.map((item) => item.value)])];
      return <details key={group} open={suggested.includes(group) || saved.length > 0} className="min-w-0 rounded-xl border border-weldoo-border-light p-torch-16">
        <summary className="cursor-pointer text-sm font-semibold text-weldoo-ink">{catalog.label} · {saved.length}</summary>
        <div className="mt-torch-12 max-h-72 overflow-y-auto">
          <table className="w-full table-fixed text-xs"><caption className="sr-only">{catalog.label}: declared skill and certification</caption>
            <thead><tr className="text-left text-weldoo-muted"><th className="w-[54%] pb-torch-8">Item</th><th className="pb-torch-8 text-center">Skill</th><th className="pb-torch-8 text-center">Certification</th></tr></thead>
            <tbody>{options.map((value) => {
              const item = saved.find((entry) => entry.value === value);
              return <tr key={value} className="border-t border-weldoo-border-light"><td className="py-torch-8 pr-torch-8 text-weldoo-slate [overflow-wrap:anywhere]">{skillDisplayLabel(group, value, true)}</td>
                {(["skill", "certification"] as const).map((key) => <td key={key} className="text-center"><input type="checkbox" className="accent-weldoo-indigo" aria-label={`${catalog.label}: ${skillDisplayLabel(group, value, true)} — ${key === "skill" ? "Skill" : "Self-declared certification"}`} checked={item?.[key] ?? false} onChange={(e) => toggle(group, value, key, e.target.checked)} /></td>)}
              </tr>;
            })}</tbody>
          </table>
        </div>

      </details>;
    })}
  </section>;
}
