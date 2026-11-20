export function jobsTechnicalEnabled() { return process.env.WELDOO_JOBS_TECHNICAL_V21_ENABLED === "true"; }
export function jobsTechnicalColumns() { return jobsTechnicalEnabled() ? ", professional_roles, welder_types, welding_positions, inspection_methods" : ""; }
