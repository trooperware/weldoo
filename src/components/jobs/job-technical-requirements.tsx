import { PROFESSIONAL_ROLES, skillDisplayLabel } from "@/lib/constants/profile-skills";
import type { JobListItem } from "@/lib/jobs/queries";

export function JobRoleChips({job}:{job:JobListItem}) {
  if (!job.professional_roles?.length) return null;
  return <div className="mb-torch-16 flex flex-wrap gap-torch-6">{job.professional_roles.map(value=><span key={value} className="rounded-2xl border border-weldoo-indigo/20 bg-weldoo-indigo/[0.07] px-torch-12 py-torch-4 text-xs font-medium text-weldoo-indigo">{PROFESSIONAL_ROLES.find(role=>role.value===value)?.label??value}</span>)}</div>;
}

export function JobTechnicalRequirements({ job }: { job: JobListItem }) {
  const groups = [
    {key:"welder_type",label:"Type of Welder",values:job.welder_types??[]},
    {key:"welding_position",label:"Welding Positions",values:job.welding_positions??[]},
    {key:"material",label:"Welding Materials",values:job.materials},
    {key:"inspection_method",label:"Inspection Methods",values:job.inspection_methods??[]},
    {key:"welding_process",label:"Welding Processes",values:job.welding_processes},
  ] as const;
  return <>
    {groups.filter(group=>group.values.length).map(group=><section key={group.key} className="mt-torch-24 border-t border-weldoo-border-light pt-torch-20" aria-label={group.label}>
      <h3 className="mb-torch-12 text-base font-bold text-weldoo-ink">{group.label}</h3>
      <div className="overflow-x-auto"><table className="w-full text-left text-size-meta text-weldoo-ink">
        <thead className="bg-weldoo-bg-strong text-xs text-weldoo-muted"><tr><th className="px-torch-12 py-torch-8 font-semibold">Item</th><th className="px-torch-8 py-torch-8 text-center font-semibold">Skills</th><th className="px-torch-8 py-torch-8 text-center font-semibold">Certification</th></tr></thead>
        <tbody>{[...new Set(group.values.map(value=>value.trim()).filter(Boolean))].map(value=><tr key={value} className="border-b border-weldoo-border-light"><td className="px-torch-12 py-torch-10">{skillDisplayLabel(group.key,value,true)}</td><td className="px-torch-8 py-torch-10 text-center" aria-label="Skill requirement">✓</td><td className="px-torch-8 py-torch-10 text-center text-weldoo-muted" aria-label={job.skill_requirements?.find(item=>item.group===group.key&&item.value===value)?.certification?"Certification required":"Certification not specified for this item"}>{job.skill_requirements?.find(item=>item.group===group.key&&item.value===value)?.certification?"✓":"—"}</td></tr>)}</tbody>
      </table></div>
    </section>)}
    {job.job_products?.length?<section className="mt-torch-24 border-t border-weldoo-border-light pt-torch-20"><h3 className="mb-torch-12 text-base font-bold">Products</h3><div className="flex flex-wrap gap-torch-8">{job.job_products.map(value=><span key={value} className="rounded-full bg-weldoo-indigo/10 px-torch-12 py-torch-4 text-xs">{value}</span>)}</div></section>:null}
    {job.required_certifications.length?<section className="mt-torch-24 border-t border-weldoo-border-light pt-torch-20"><h3 className="mb-torch-12 text-base font-bold">Required certifications</h3><ul className="list-disc space-y-torch-4 pl-torch-20 text-sm">{job.required_certifications.map(value=><li key={value}>{value}</li>)}</ul></section>:null}
    {(job.skills.length||job.tools.length)?<div className="mt-torch-20 space-y-torch-8 text-sm">{job.skills.length?<p><strong>Skills: </strong>{job.skills.join(", ")}</p>:null}{job.tools.length?<p><strong>Tools: </strong>{job.tools.join(", ")}</p>:null}</div>:null}
  </>;
}
