import {jobVisibilityColumns} from "@/lib/jobs/visibility";
import { jobFormV23Columns, jobFormV23Enabled } from "@/lib/jobs/form-v23";
import { jobAttachmentsEnabled } from "@/lib/jobs/attachments";
import { jobsSalaryColumns } from "@/lib/jobs/salary";
import { jobsTechnicalColumns } from "@/lib/jobs/technical";
import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database, Tables } from "@/types/database";

export type CompanyJob = Pick<
  Tables<"jobs">,
  | "application_deadline"
  | "application_mode"
  | "area"
  | "benefits"
  | "closed_at"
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
  | "status"
  | "title"
  | "tools"
  | "travel_required"
  | "welding_processes"
  | "work_mode"
> & Partial<Pick<Tables<"jobs">, "professional_roles" | "welder_types" | "welding_positions" | "inspection_methods" | "salary_period" | "attachments" | "hidden_previous_status" | "display_company_name" | "salary_text" | "skill_requirements" | "job_products">>;

export type CompanyForJobs = Pick<Tables<"companies">, "id" | "location" | "name"> & { ownerColumn?: "company_id" | "training_provider_id" };

export async function getOwnedCompanyForJobs(
  supabase: SupabaseClient<Database>,
  profileId: string,
  profileType = "company",
) {
  const school = profileType === "training_provider" && jobFormV23Enabled();
  const { data, error } = await supabase
    .from(school ? "training_providers" : "companies")
    .select("id, name, location")
    .eq("owner_profile_id", profileId)
    .maybeSingle();

  if (error) throw new Error(error.message);

  return data ? {...(data as CompanyForJobs), ownerColumn: school ? "training_provider_id" : "company_id"} as CompanyForJobs : null;
}

export const COMPANY_JOBS_PAGE_SIZE = 20;
export function companyJobsPage(value?: string | string[]) {
  return typeof value === "string" && /^[1-9][0-9]{0,3}$/.test(value) ? Number(value) : 1;
}
const companyJobColumns = "id, title, description, responsibilities, requirements, location, work_mode, contract_type, salary_min, salary_max, salary_currency, salary_visible, area, skills, tools, external_apply_url, application_mode, application_deadline, welding_processes, materials, required_certifications, experience_level, travel_required, benefits, status, published_at, closed_at, created_at";
export async function getCompanyJobs(supabase: SupabaseClient<Database>, companyId: string, page = 1, ownerColumn: "company_id" | "training_provider_id" = "company_id") {
  const offset = (companyJobsPage(String(page)) - 1) * COMPANY_JOBS_PAGE_SIZE;
  const { data, error } = await supabase.from("jobs").select(companyJobColumns + jobsTechnicalColumns() + jobsSalaryColumns() + jobFormV23Columns() + jobVisibilityColumns() + (jobAttachmentsEnabled() ? ", attachments" : "")).eq(ownerColumn, companyId).neq("status","removed")
    .order("created_at", { ascending: false }).order("id", { ascending: false }).range(offset, offset + COMPANY_JOBS_PAGE_SIZE);
  if (error) throw new Error("Could not load company jobs.");
  const rows = (data ?? []) as CompanyJob[];
  return { items: rows.slice(0, COMPANY_JOBS_PAGE_SIZE), hasMore: rows.length > COMPANY_JOBS_PAGE_SIZE };
}
export async function getOwnedJobForManagement(supabase: SupabaseClient<Database>, companyId: string, jobId: string, ownerColumn: "company_id" | "training_provider_id" = "company_id") {
  const { data, error } = await supabase.from("jobs").select(companyJobColumns + jobsTechnicalColumns() + jobsSalaryColumns() + jobFormV23Columns() + jobVisibilityColumns() + (jobAttachmentsEnabled() ? ", attachments" : "")).eq(ownerColumn, companyId).neq("status","removed").eq("id", jobId).maybeSingle();
  if (error) throw new Error("Could not load this job.");
  return data as CompanyJob | null;
}
