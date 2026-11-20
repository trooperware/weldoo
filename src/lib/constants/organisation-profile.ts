export const BUSINESS_TYPES = [
  { value: "manufacturer_producer", label: "Manufacturer / Producer" },
  { value: "distributor_wholesaler", label: "Distributor / Wholesaler" },
  { value: "service_provider", label: "Service Provider" },
] as const;

export type BusinessType = (typeof BUSINESS_TYPES)[number]["value"];
export type OrganisationStatus = "none" | "hiring";

export function businessTypeLabel(value: string) {
  return BUSINESS_TYPES.find((item) => item.value === value)?.label ?? value;
}
