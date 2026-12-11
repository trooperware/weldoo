import { featureEnabled } from "@/lib/features";
export function organisationDetailsEnabled() {
  return featureEnabled("ORGANISATION_PROFILE_V21");
}

export function organisationDetailsColumns(columns: string) {
  return columns + ((organisationDetailsEnabled() || featureEnabled("ORGANISATION_SECTIONS_V23")) ? ", current_status, business_types" : "");
}
