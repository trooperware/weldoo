import { featureEnabled } from "@/lib/features";
export function jobsTechnicalEnabled() { return featureEnabled("JOBS_TECHNICAL_V21"); }
export function jobsTechnicalColumns() { return jobsTechnicalEnabled() ? ", professional_roles, welder_types, welding_positions, inspection_methods" : ""; }
