import { PROFESSIONAL_ROLES } from "@/lib/constants/profile-skills";
import { getJobsHref, parseJobFilters, type JobListItem } from "@/lib/jobs/queries";

export function formatJobSalary(job: Pick<JobListItem,"salary_visible"|"salary_min"|"salary_max"|"salary_currency"|"salary_period"|"salary_text">) {
  if (job.salary_visible !== false && job.salary_text) return job.salary_text;
  if(job.salary_visible===false || job.salary_min==null && job.salary_max==null) return null;
  let formatter: Intl.NumberFormat;
  let currencyMissing = false;
  try { formatter=new Intl.NumberFormat("en",{currency:job.salary_currency?.trim()||"EUR",maximumFractionDigits:0,style:"currency"}); }
  catch { currencyMissing = true; formatter=new Intl.NumberFormat("en",{maximumFractionDigits:0}); }
  const amountValue = job.salary_min!=null && job.salary_max!=null ? `${formatter.format(job.salary_min)} - ${formatter.format(job.salary_max)}` : job.salary_min!=null ? `From ${formatter.format(job.salary_min)}` : `Up to ${formatter.format(job.salary_max!)}`;
  const amount = currencyMissing ? `${amountValue} · Currency not specified` : amountValue;
  const period = job.salary_period;
  return period ? `${amount} / ${period}` : period === null ? `${amount} · Period not specified` : amount;
}
export function jobExternalUrl(value?: string|null) {
  if(!value) return null;
  try { const url=new URL(value);return ["https:","http:"].includes(url.protocol)&&!url.username&&!url.password ? url.href : null; } catch { return null; }
}
export function jobReturnHref(value?: string|string[]) {
  const raw=Array.isArray(value)?value[0]:value;
  if(!raw || raw.length>2048 || !(raw==="/jobs"||raw.startsWith("/jobs?"))) return "/jobs";
  const params=new URL(raw,"https://weldoo.invalid").searchParams;
  return getJobsHref(parseJobFilters({q:params.get("q")??undefined,salary:params.getAll("salary"),role:params.getAll("role"),welderType:params.getAll("welderType"),position:params.getAll("position"),inspection:params.getAll("inspection"),area:params.getAll("area"),location:params.getAll("location"),process:params.getAll("process"),material:params.getAll("material"),contractType:params.getAll("contractType"),workMode:params.getAll("workMode"),company:params.get("company")??undefined,experience:params.get("experience")??undefined,travel:params.get("travel")??undefined,page:params.get("page")??undefined}));
}


type TechnicalJob = Pick<JobListItem, "welding_processes" | "materials" | "skills" | "tools" | "required_certifications" | "professional_roles" | "welder_types" | "welding_positions" | "inspection_methods">;
export function jobTechnicalGroups(job: TechnicalJob) {
  const groups = [
    { label: "Roles", values: (job.professional_roles ?? []).map(value => PROFESSIONAL_ROLES.find(role => role.value === value)?.label ?? value) },
    { label: "Type of Welder", values: job.welder_types ?? [] },
    { label: "Welding positions", values: job.welding_positions ?? [] },
    { label: "Inspection methods", values: job.inspection_methods ?? [] },
    { label: "Welding processes", values: job.welding_processes },
    { label: "Materials", values: job.materials },
    { label: "Skills", values: job.skills },
    { label: "Tools", values: job.tools },
    { label: "Required certifications", values: job.required_certifications },
  ];
  return groups.map(group => ({ ...group, values: [...new Set(group.values.map(value => value.trim()).filter(Boolean))] })).filter(group => group.values.length);
}
export function jobTags(job: TechnicalJob) {
  return [...new Set(jobTechnicalGroups(job).flatMap(group => group.values))];
}

export function companyJobId(value?: string | string[]) {
  return typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value) ? value : null;
}
export function companyJobsReturn(value: string | string[] | undefined, ownProfileHref?: string | null) {
  if (typeof value !== "string" || value.length > 2048) return null;
  if (value === "/jobs" || value.startsWith("/jobs?")) return jobReturnHref(value);
  if (!ownProfileHref) return null;
  try {
    const url = new URL(value, "https://weldoo.invalid"), own = new URL(ownProfileHref, "https://weldoo.invalid");
    if (url.origin !== own.origin || url.pathname !== own.pathname || url.searchParams.get("tab") !== "jobs") return null;
    const params = new URLSearchParams({ tab: "jobs" });
    for (const key of ["createdJobsPage", "savedJobsPage", "appliedPage"]) {
      const page = url.searchParams.get(key);
      if (page && /^[1-9][0-9]{0,3}$/.test(page)) params.set(key, page);
    }
    return `${own.pathname}?${params}`;
  } catch { return null; }
}
export function companyJobHref(jobId?: string | null, returnTo?: string | null, page = 1) {
  const params = new URLSearchParams();
  if (page > 1 && page <= 9999 && Number.isInteger(page)) params.set("page", String(page));
  if (jobId) params.set("job", jobId);
  if (returnTo) params.set("returnTo", returnTo);
  return `/company/jobs${params.size ? `?${params}` : ""}`;
}
