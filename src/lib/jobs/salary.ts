import { featureEnabled } from "@/lib/features";
import { jobsTechnicalEnabled } from "@/lib/jobs/technical";
export const JOB_SALARY_PERIODS = [{value:"hour",label:"Per hour"},{value:"month",label:"Per month"},{value:"year",label:"Per year"}] as const;
export const JOB_SALARY_BANDS = [{value:"under25",label:"Under €25k"},{value:"25to35",label:"€25k – €35k"},{value:"35to50",label:"€35k – €50k"},{value:"50to70",label:"€50k – €70k"},{value:"70plus",label:"€70k+"}] as const;
export type JobSalaryBand = (typeof JOB_SALARY_BANDS)[number]["value"];
export function jobsSalaryEnabled() { return jobsTechnicalEnabled() && featureEnabled("JOBS_SALARY_V21"); }
export function jobsSalaryColumns() { return jobsSalaryEnabled() ? ", salary_period" : ""; }
