import type { CompanyJob } from "./company-management";

type Salary = Pick<CompanyJob, "salary_min" | "salary_max" | "salary_text" | "salary_period" | "salary_currency" | "salary_visible">;
export const salaryChoices = Array.from({length:15}, (_, i) => String((i + 1) * 10000));
export function salaryChoiceLabel(value:string) {
  return value === "150000" ? "150K+" : (Number(value) / 1000) + "K";
}

export function salarySelection(job?:Salary|null) {
  const minimum = String(job?.salary_min ?? "");
  const maximum = String(job?.salary_max ?? "");
  if (!job || (!minimum && !maximum && !job.salary_text)) return {minimum:"",maximum:""};
  const openMaximum = job.salary_text?.endsWith(" – €150K+") && !maximum;
  if (job.salary_visible && job.salary_currency === "EUR" && job.salary_period === "year"
      && (!minimum || salaryChoices.includes(minimum)) && (!maximum || salaryChoices.includes(maximum))
      && (minimum || maximum) && maximum !== "150000") {
    return {minimum, maximum:openMaximum ? "150000" : maximum};
  }
  return {minimum:"legacy",maximum:""};
}

export function salaryForSave(minimum:string, maximum:string, job?:Salary|null) {
  const initial = salarySelection(job);
  if (job && minimum === initial.minimum && maximum === initial.maximum) {
    return {salaryMin:String(job.salary_min ?? ""),salaryMax:String(job.salary_max ?? ""),
      salaryPeriod:job.salary_period ?? "",salaryCurrency:job.salary_currency ?? "EUR",
      salaryVisible:String(job.salary_visible ?? false), salaryText:job.salary_text ?? ""};
  }
  const lower = minimum === "legacy" ? "" : minimum;
  const text = [lower,maximum].filter(Boolean).map(value => "€" + salaryChoiceLabel(value)).join(" – ");
  return {salaryMin:lower || (maximum === "150000" ? maximum : ""),salaryMax:maximum === "150000" ? "" : maximum,
    salaryPeriod:text ? "year" : "",salaryCurrency:"EUR",salaryVisible:String(Boolean(text)),salaryText:text};
}
