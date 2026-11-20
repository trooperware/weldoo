import Link from "next/link";
import { PublicProfileSectionCard } from "@/components/profile/public-profile-layout";
import { PROFESSIONAL_ROLES, SKILL_CATALOG, SKILL_GROUPS, suggestedSkillGroups, skillDisplayLabel, WELDING_POSITION_DISPLAY, type SkillDeclaration } from "@/lib/constants/profile-skills";

export function ProfessionalSkillsCard({ roles, declarations, isOwner }: { roles: string[]; declarations: SkillDeclaration[]; isOwner: boolean }) {
  return <PublicProfileSectionCard title="Role & Skills" action={isOwner ? <Link aria-label="Edit Role and Skills" className="shrink-0 rounded-full border border-weldoo-border-light px-torch-12 py-torch-6 text-xs font-semibold text-weldoo-slate" href="/profile/edit#role-skills">Edit</Link> : undefined}>
    <div className="flex flex-wrap gap-torch-8">{roles.map((value) => <span key={value} className="rounded-full border border-weldoo-indigo/20 bg-weldoo-indigo/5 px-torch-12 py-torch-6 text-xs font-semibold text-weldoo-indigo">{PROFESSIONAL_ROLES.find((role) => role.value === value)?.label ?? value}</span>)}</div>
    {!roles.length ? <p className="text-sm text-weldoo-muted">No professional roles added yet.</p> : null}
    <p className="mt-torch-12 text-xs leading-torch-1-4 text-weldoo-muted">Skills and certifications are self-declared. Weldoo has not verified these qualifications.</p>
    {SKILL_GROUPS.filter((group) => suggestedSkillGroups(roles).includes(group)).map((group) => {
      const items = declarations.filter((item) => item.group === group);
      if (!items.length) return null;
      return <div key={group} className="mt-torch-20"><h3 className="mb-torch-8 text-sm font-semibold text-weldoo-ink">{SKILL_CATALOG[group].label}</h3>
        <table className="w-full table-fixed text-xs"><caption className="sr-only">{SKILL_CATALOG[group].label}: member declarations</caption>
          <thead><tr className="text-left text-weldoo-muted"><th className="w-[54%] pb-torch-8">Item</th><th className="pb-torch-8 text-center">Skill</th><th className="pb-torch-8 text-center">Certification</th></tr></thead>
          <tbody>{items.map((item) => <tr className="border-t border-weldoo-border-light" key={item.value}><td className="py-torch-8 pr-torch-8 text-weldoo-slate [overflow-wrap:anywhere]">{skillDisplayLabel(group, item.value)}{group === "welding_position" && WELDING_POSITION_DISPLAY[item.value] ? <span className="block text-size-badge text-weldoo-muted">ASME: {WELDING_POSITION_DISPLAY[item.value].asme}</span> : null}{!SKILL_CATALOG[group].values.includes(item.value) ? <span className="mt-torch-4 block text-size-badge text-weldoo-muted">Saved custom value</span> : null}</td><td className="text-center">{item.skill ? "Declared" : "—"}</td><td className="text-center">{item.certification ? "Declared" : "—"}</td></tr>)}</tbody>
        </table>
      </div>;
    })}
    {!declarations.length ? <p className="mt-torch-16 text-sm text-weldoo-muted">No skills added yet.</p> : null}
  </PublicProfileSectionCard>;
}
