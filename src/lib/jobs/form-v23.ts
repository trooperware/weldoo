import { featureEnabled } from "@/lib/features";
import { z } from "zod";
import { SKILL_GROUPS, type SkillDeclaration } from "@/lib/constants/profile-skills";
import { skillDeclarationsSchema } from "@/lib/validators/professional-profile";

export const JOB_PRODUCTS = ["Welding Consumables", "Welding Equipment", "Cutting", "Heating", "Safety"] as const;
export const jobRequirementsSchema = skillDeclarationsSchema.refine(items => items.every(item => item.value.length <= 120 && !/[\u0000-\u001f]/.test(item.value) && (!item.certification || item.skill)), "Review the selected skills and certifications.");
export const jobProductsSchema = z.array(z.enum(JOB_PRODUCTS)).max(5).refine(items => new Set(items).size === items.length);
export function jobFormV23Enabled() { return featureEnabled("JOB_FORM_V23"); }
export function jobFormV23Columns() { return jobFormV23Enabled() ? ", display_company_name, salary_text, skill_requirements, job_products" : ""; }
export function jobRequirementArrays(items: SkillDeclaration[]) {
  const values = (group: typeof SKILL_GROUPS[number]) => items.filter(item => item.group === group && item.skill).map(item => item.value);
  return {welder_types:values("welder_type"),welding_positions:values("welding_position"),materials:values("material"),inspection_methods:values("inspection_method"),welding_processes:values("welding_process")};
}

export function jobRequirementsForForm(job?: {skill_requirements?:SkillDeclaration[];welder_types?:string[];welding_positions?:string[];materials?:string[];inspection_methods?:string[];welding_processes?:string[]}|null) {
  const result = [...(job?.skill_requirements ?? [])];
  for (const [group,values] of [["welder_type",job?.welder_types],["welding_position",job?.welding_positions],["material",job?.materials],["inspection_method",job?.inspection_methods],["welding_process",job?.welding_processes]] as const) {
    for (const value of values ?? []) if (!result.some(item=>item.group===group&&item.value===value)) result.push({group,value,skill:true,certification:false});
  }
  return result;
}
