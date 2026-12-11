import { featureEnabled } from "@/lib/features";
import { jobFormV23Columns, jobFormV23Enabled } from "@/lib/jobs/form-v23";
import { jobsSalaryColumns, jobsSalaryEnabled, JOB_SALARY_BANDS, type JobSalaryBand } from "@/lib/jobs/salary";
import { jobsTechnicalEnabled, jobsTechnicalColumns } from "@/lib/jobs/technical";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database, Enums, Tables } from "@/types/database";

export type JobFilters = {
  salaryBand?: JobSalaryBand;
  salaryBands?: JobSalaryBand[];
  roles?: string[];
  welderTypes?: string[];
  positions?: string[];
  inspectionMethods?: string[];
  page?: number;
  processes?: string[];
  materials?: string[];
  areas?: string[];
  company?: string;
  contractTypes?: Array<Enums<"contract_type">>;
  experienceLevel?: string;
  locations?: string[];
  query?: string;
  travelRequired?: "false" | "true";
  workModes?: Array<Enums<"work_mode">>;
};

type CompanySummary = Pick<
  Tables<"companies">,
  "id" | "location" | "logo_url" | "name" | "sector"
>;

export type JobListItem = Pick<
  Tables<"jobs">,
  | "application_deadline"
  | "application_mode"
  | "area"
  | "benefits"
  | "company_id"
  | "contract_type"
  | "created_at"
  | "description"
  | "experience_level"
  | "external_apply_url"
  | "id"
  | "location"
  | "materials"
  | "published_at"
  | "required_certifications"
  | "requirements"
  | "responsibilities"
  | "salary_currency"
  | "salary_max"
  | "salary_min"
  | "salary_visible"
  | "skills"
  | "tools"
  | "title"
  | "travel_required"
  | "welding_processes"
  | "work_mode"
> & Partial<Pick<Tables<"jobs">, "professional_roles" | "welder_types" | "welding_positions" | "inspection_methods" | "salary_period" | "display_company_name" | "salary_text" | "skill_requirements" | "job_products">> & {
  employerHidden?:boolean;
  company: CompanySummary | null;
};

export type JobsListingResult = {
  locations?: string[];
  items: JobListItem[];
  totalCount: number;
  page?: number;
};

function normalizeFilter(value?: string | string[]) {
  const normalized = (Array.isArray(value) ? value[0] : value)?.trim();
  return normalized ? normalized.slice(0, 120) : undefined;
}

function normalizeFilterValues(value?: string | string[]) {
  const values = Array.isArray(value) ? value : value ? [value] : [];

  return values
    .flatMap((item) => item.split(","))
    .map((item) => normalizeFilter(item))
    .filter(Boolean).slice(0,24) as string[];
}

function literalFilterValues(value?: string | string[]) {
  return [...new Set((Array.isArray(value) ? value : value ? [value] : []).map(item => item.trim()).filter(item => item.length > 0 && item.length <= 120 && !/[\u0000-\u001f]/.test(item)))].slice(0,24);
}
function includesText(value: string | null | undefined, filter?: string) {
  if (!filter) return true;
  return Boolean(value?.toLowerCase().includes(filter.toLowerCase()));
}

function arrayIncludesText(values: string[], filter?: string) {
  if (!filter) return true;
  return values.some((value) => value.toLowerCase().includes(filter.toLowerCase()));
}

function isContractType(value?: string): value is Enums<"contract_type"> {
  return (
    value === "full_time" ||
    value === "part_time" ||
    value === "contract" ||
    value === "temporary" ||
    value === "freelance"
  );
}

function isWorkMode(value?: string): value is Enums<"work_mode"> {
  return value === "on_site" || value === "hybrid" || value === "remote";
}

export function parseJobFilters(params: {
  salary?: string | string[];
  role?: string | string[];
  welderType?: string | string[];
  position?: string | string[];
  inspection?: string | string[];
  area?: string | string[];
  company?: string;
  contractType?: string | string[];
  experience?: string;
  location?: string | string[];
  page?: string;
  material?: string | string[];
  process?: string | string[];
  q?: string;
  travel?: string;
  workMode?: string | string[];
}): JobFilters {
  const contractTypes = normalizeFilterValues(params.contractType).filter(isContractType);
  const areas = normalizeFilterValues(params.area);
  const locations = literalFilterValues(params.location);
  const workModes = normalizeFilterValues(params.workMode).filter(isWorkMode);
  const travel = normalizeFilter(params.travel);

  return {
    ...(jobsSalaryEnabled() ? { salaryBands: JOB_SALARY_BANDS.filter(band => (Array.isArray(params.salary) ? params.salary : [params.salary]).includes(band.value)).map(band => band.value) } : {}),
    ...(jobsTechnicalEnabled() ? {
      roles: literalFilterValues(params.role),
      welderTypes: literalFilterValues(params.welderType),
      positions: literalFilterValues(params.position),
      inspectionMethods: literalFilterValues(params.inspection),
    } : {}),
    page: Math.min(10000,Math.max(1,Number.parseInt(normalizeFilter(params.page) ?? "1",10)||1)),
    processes: [...new Set(normalizeFilterValues(params.process))],
    materials: [...new Set(normalizeFilterValues(params.material))],
    areas: areas.length ? [...new Set(areas)] : undefined,
    company: normalizeFilter(params.company),
    contractTypes: contractTypes.length ? [...new Set(contractTypes)] : undefined,
    experienceLevel: normalizeFilter(params.experience),
    locations: locations.length ? locations : undefined,
    query: normalizeFilter(params.q),
    travelRequired: travel === "true" || travel === "false" ? travel : undefined,
    workModes: workModes.length ? [...new Set(workModes)] : undefined,
  };
}

export function getJobsHref(filters: JobFilters) {
  const params = new URLSearchParams();

  (filters.salaryBands ?? (filters.salaryBand ? [filters.salaryBand] : [])).forEach(band => params.append("salary", band));
  filters.roles?.forEach(value => params.append("role", value));
  filters.welderTypes?.forEach(value => params.append("welderType", value));
  filters.positions?.forEach(value => params.append("position", value));
  filters.inspectionMethods?.forEach(value => params.append("inspection", value));
  if ((filters.page ?? 1)>1) params.set("page",String(filters.page));
  filters.processes?.forEach(value=>params.append("process",value));
  filters.materials?.forEach(value=>params.append("material",value));
  filters.areas?.forEach((area) => params.append("area", area));
  if (filters.query) params.set("q", filters.query);
  filters.locations?.forEach((location) => params.append("location", location));
  filters.contractTypes?.forEach((contractType) => params.append("contractType", contractType));
  filters.workModes?.forEach((workMode) => params.append("workMode", workMode));
  if (filters.travelRequired) params.set("travel", filters.travelRequired);
  if (filters.experienceLevel) params.set("experience", filters.experienceLevel);
  if (filters.company) params.set("company", filters.company);

  const query = params.toString();
  return query ? `/jobs?${query}` : "/jobs";
}

export function hasActiveJobFilters(filters: JobFilters) {
  return Boolean(
    filters.salaryBands?.length || filters.salaryBand || filters.roles?.length || filters.welderTypes?.length || filters.positions?.length || filters.inspectionMethods?.length || filters.processes?.length || filters.materials?.length || filters.areas?.length ||
      filters.query ||
      filters.locations?.length ||
      filters.contractTypes?.length ||
      filters.workModes?.length ||
      filters.travelRequired ||
      filters.experienceLevel ||
      filters.company,
  );
}

export async function getJobsListing(
  supabase: SupabaseClient<Database>,
  filters: JobFilters,
): Promise<JobsListingResult> {
  if (jobsTechnicalEnabled() || featureEnabled("JOBS_DISCOVERY_V21")) {
    const {page,salaryBands,...criteria}=filters;
    const salaryCriteria = salaryBands?.length ? salaryBands.length === 1 ? {...criteria,salaryBand:salaryBands[0]} : {...criteria,salaryBands} : criteria;
    const args: Database["public"]["Functions"]["jobs_discovery_page"]["Args"] = {filters:salaryCriteria,page_number:page ?? 1};
    // The hand-maintained Supabase schema needs the same typed boundary as existing RPCs.
    const {data,error}=await supabase.rpc((jobsSalaryEnabled() ? "jobs_discovery_salary_page" : jobsTechnicalEnabled() ? "jobs_discovery_technical_page" : "jobs_discovery_page") as never,args as never);
    if(error || !data) throw new Error("Could not load filtered jobs.");
    const result = z.object({items:z.array(z.object({id:z.string().uuid(),title:z.string(),skills:z.array(z.string()),tools:z.array(z.string()),welding_processes:z.array(z.string()),materials:z.array(z.string()),required_certifications:z.array(z.string()),...(jobsSalaryEnabled()?{salary_period:z.enum(["hour","month","year"]).nullable()}:{}),...(jobsTechnicalEnabled()?{professional_roles:z.array(z.string()).max(10),welder_types:z.array(z.string()).max(24),welding_positions:z.array(z.string()).max(24),inspection_methods:z.array(z.string()).max(24)}:{})}).passthrough()).max(20),locations:z.array(z.string()).max(200),totalCount:z.number().int().nonnegative(),page:z.number().int().positive()}).parse(data) as unknown as JobsListingResult;
    return {...result,items:result.items.map(job=>({...job,company:job.company&&job.display_company_name?{...job.company,name:job.display_company_name}:job.company}))};
  }
  let jobsQuery = supabase
    .from("jobs")
    .select(
      "id, company_id, title, description, responsibilities, requirements, location, work_mode, contract_type, salary_min, salary_max, salary_currency, salary_visible, area, skills, tools, external_apply_url, application_mode, application_deadline, welding_processes, materials, required_certifications, experience_level, travel_required, benefits, published_at, created_at, companies(id, name, sector, location, logo_url)" + jobsTechnicalColumns() + jobsSalaryColumns() + jobFormV23Columns() + (jobFormV23Enabled() ? ", training_providers(id, name, location, logo_url)" : ""),
      { count: "exact" },
    )
    .eq("status", "published")
    .order("published_at", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false })
    .limit(100);

  if (filters.contractTypes?.length) {
    jobsQuery = jobsQuery.in("contract_type", filters.contractTypes);
  }

  if (filters.workModes?.length) {
    jobsQuery = jobsQuery.in("work_mode", filters.workModes);
  }

  if (filters.travelRequired) {
    jobsQuery = jobsQuery.eq("travel_required", filters.travelRequired === "true");
  }

  const { data, error } = await jobsQuery;

  if (error) {
    throw new Error(error.message);
  }

  const rows = (data ?? []) as Array<
    Omit<JobListItem, "company"> & {
      companies: CompanySummary | null; training_providers?: Omit<CompanySummary,"sector"> | null;
    }
  >;
  const items = rows
    .map<JobListItem>((row) => ({
      ...row,
      company: row.companies ? {...row.companies,name:row.display_company_name??row.companies.name} : row.training_providers ? {...row.training_providers,sector:null,name:row.display_company_name??row.training_providers.name} : null,
    }))
    .filter((job) => {
      const query = filters.query;
      const queryMatches =
        !query ||
        includesText(job.title, query) ||
        includesText(job.description, query) ||
        includesText(job.area, query) ||
        includesText(job.location, query) ||
        includesText(job.experience_level, query) ||
        includesText(job.company?.name, query) ||
        arrayIncludesText(job.skills, query) ||
        arrayIncludesText(job.tools, query) ||
        arrayIncludesText(job.welding_processes, query) ||
        arrayIncludesText(job.materials, query) ||
        arrayIncludesText(job.required_certifications, query);

      return (
        queryMatches &&
        (!filters.processes?.length || filters.processes.some(v=>job.welding_processes.some(x=>x.toLowerCase()===v.toLowerCase()))) &&
        (!filters.materials?.length || filters.materials.some(v=>job.materials.some(x=>x.toLowerCase()===v.toLowerCase()))) &&
        includesText(job.company?.name, filters.company) &&
        includesText(job.experience_level, filters.experienceLevel) &&
        (!filters.locations?.length ||
          filters.locations.some(
            (location) =>
              includesText(job.location, location) ||
              includesText(job.company?.location, location),
          )) &&
        (!filters.areas?.length ||
          filters.areas.some(
            (area) =>
              includesText(job.title, area) ||
              includesText(job.description, area) ||
              includesText(job.area, area) ||
              includesText(job.experience_level, area) ||
              includesText(job.company?.sector, area) ||
              arrayIncludesText(job.skills, area) ||
              arrayIncludesText(job.tools, area) ||
              arrayIncludesText(job.welding_processes, area) ||
              arrayIncludesText(job.materials, area) ||
              arrayIncludesText(job.required_certifications, area),
          ))
      );
    });

  return {
    items,
    totalCount: items.length,
  };
}

export async function getPublishedJobById(
  supabase: SupabaseClient<Database>,
  jobId: string,
) {
  if (!z.string().uuid().safeParse(jobId).success) return null;
  const { data, error } = await supabase
    .from("jobs")
    .select(
      "id, company_id, title, description, responsibilities, requirements, location, work_mode, contract_type, salary_min, salary_max, salary_currency, salary_visible, area, skills, tools, external_apply_url, application_mode, application_deadline, welding_processes, materials, required_certifications, experience_level, travel_required, benefits, published_at, created_at, companies(id, name, sector, location, logo_url)" + jobsTechnicalColumns() + jobsSalaryColumns() + jobFormV23Columns() + (jobFormV23Enabled() ? ", training_providers(id, name, location, logo_url)" : ""),
    )
    .eq("id", jobId)
    .eq("status", "published")
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  if (!data) return null;

  const row = data as Omit<JobListItem, "company"> & {
    companies: CompanySummary | null; training_providers?: Omit<CompanySummary,"sector"> | null;
  };

  return {
    ...row,
    company: row.companies ? {...row.companies,name:row.display_company_name??row.companies.name} : row.training_providers ? {...row.training_providers,sector:null,name:row.display_company_name??row.training_providers.name} : null,
  } satisfies JobListItem;
}
