export function organisationDetailsEnabled() {
  return process.env.WELDOO_ORGANISATION_PROFILE_V21_ENABLED === "true";
}

export function organisationDetailsColumns(columns: string) {
  return columns + ((organisationDetailsEnabled() || process.env.WELDOO_ORGANISATION_SECTIONS_V23_ENABLED === "true") ? ", current_status, business_types" : "");
}
