// Product catalogue shared by Profile and future Network/Jobs/Academy filters.
// Values describe member declarations; they do not establish a qualification.
export const PROFESSIONAL_ROLES = [
  { value: "welder", label: "Welder" },
  { value: "welding_specialist", label: "Welding Specialist" },
  { value: "welding_instructor", label: "Welding Instructor" },
  { value: "welding_inspector", label: "Welding Inspector" },
  { value: "welding_technician", label: "Welding Technician" },
  { value: "welding_engineer", label: "Welding Engineer" },
  { value: "service_technician", label: "Service Technician" },
  { value: "human_resources", label: "Human Resources" },
  { value: "sales_person", label: "Sales Person" },
  { value: "others", label: "Others" },
] as const;

export const PROFESSIONAL_AVAILABILITY = [
  { value: "available", label: "Available" },
  { value: "open_to_opportunities", label: "Open to work" },
  { value: "not_available", label: "Not available" },
] as const;

export function availabilityLabel(value: string) {
  return PROFESSIONAL_AVAILABILITY.find((item) => item.value === value)?.label ?? value;
}

export const SKILL_GROUPS = ["welder_type", "welding_position", "material", "inspection_method", "welding_process"] as const;
export type SkillGroup = (typeof SKILL_GROUPS)[number];
export type SkillDeclaration = { group: SkillGroup; value: string; skill: boolean; certification: boolean };

export const SKILL_CATALOG: Record<SkillGroup, { label: string; values: readonly string[] }> = {
  welder_type: { label: "Type of Welder", values: [
    "Stick Welder (SMAW)", "TIG Welder (GTAW)", "MIG / MAG Welder (GMAW)",
    "Flux-Cored Arc Welder (FCAW)", "Submerged Arc Welder (SAW)", "Laser Welder",
    "Plasma Arc Welder", "Gas Welder", "Friction Welder", "Ultrasonic Welder",
    "Explosion Welder", "Electron Beam Welder", "Cold Welder", "Resistance Welder",
    "Spot Welder", "Seam Welding", "Robot Welder", "Cobot Welder", "Plastic Welder", "Underwater Welder",
  ] },
  // Keep context with the position code: PA/PC alone identify several rows in v21.
  // No ISO/ASME equivalence or qualification is inferred from these product labels.
  welding_position: { label: "Welding Positions", values: [
    "PA — Flat butt weld", "PG — Downward butt weld", "PC — Horizontal butt weld", "PE — Overhead butt weld", "PF — Vertical up butt weld",
    "PA — Pipe rotating in flat position", "PC — Pipe fixed vertically", "PJ — Horizontal pipe downward", "PH — Horizontal pipe upward",
    "J-LO45 — Pipe at 45° downward", "H-LO45 — Pipe at 45° upward", "PA — Flat fillet weld", "PB — Horizontal/vertical fillet weld",
    "PD — Horizontal to overhead fillet", "PG — Downward fillet weld", "PF — Vertical up fillet weld", "PA — Rotating pipe fillet weld",
    "PB — Fixed horizontal fillet", "PJ — Horizontal falling fillet", "PD — Vertical fillet position",
  ] },
  material: { label: "Welding Materials", values: [
    "Carbon steel", "Stainless steel", "Aluminium", "Copper", "Brass", "Bronze", "Zinc", "Gold", "Silver", "Platinum",
    "Titanium", "Magnesium", "Nickel alloys", "Superalloys", "Tungsten", "Molybdenum", "Plastic",
  ] },
  inspection_method: { label: "Inspection Methods", values: [
    "Pre-weld inspection", "During-weld inspection", "Post-weld inspection", "Ultrasonic Testing (UT)", "Radiographic Testing (RT)",
    "Magnetic Particle Inspection", "Liquid Penetrant Testing (PT)", "Eddy Current Testing (ET)", "Post-weld destructive testing",
    "Tensile testing", "Bend testing", "Impact testing",
  ] },
  // The established stored values TIG / MIG/MAG / SMAW remain exact-match filter values.
  welding_process: { label: "Welding processes", values: [
    "SMAW", "TIG", "MIG/MAG", "FCAW", "SAW", "Laser welding", "PAW", "Gas welding", "Friction welding", "Ultrasonic welding",
    "Explosion welding", "Electron beam welding", "Cold welding", "Resistance welding", "Spot welding", "Seam welding",
    "Robotics welding", "Cobots welding", "Plastic welding", "Underwater welding",
  ] },
};

export function suggestedSkillGroups(roles: readonly string[]): SkillGroup[] {
  const groups = new Set<SkillGroup>();
  if (roles.some((role) => ["welder", "welding_specialist", "welding_instructor"].includes(role))) {
    groups.add("welder_type"); groups.add("welding_position"); groups.add("material");
  }
  if (roles.includes("welding_inspector")) groups.add("inspection_method");
  return SKILL_GROUPS.filter((group) => groups.has(group));
}

// Display labels copied from the v23 prototype; canonical stored filter values stay unchanged.
export const WELDING_POSITION_DISPLAY: Record<string, { label: string; asme: string }> = {
  "PA — Flat butt weld": { label: "PA — Flat butt weld position", asme: "1G" },
  "PG — Downward butt weld": { label: "PG — Downward butt weld", asme: "3Gd" },
  "PC — Horizontal butt weld": { label: "PC — Horizontal butt weld", asme: "2G" },
  "PE — Overhead butt weld": { label: "PE — Overhead butt weld", asme: "4G" },
  "PF — Vertical up butt weld": { label: "PF — Vertical up butt weld", asme: "3Gu" },
  "PA — Pipe rotating in flat position": { label: "PA — Pipe rotating in flat position", asme: "1G" },
  "PC — Pipe fixed vertically": { label: "PC — Pipe fixed vertically", asme: "2G" },
  "PJ — Horizontal pipe downward": { label: "PJ — Horizontal pipe weld downward", asme: "5Gd" },
  "PH — Horizontal pipe upward": { label: "PH — Horizontal pipe weld upward", asme: "5Gu" },
  "J-LO45 — Pipe at 45° downward": { label: "J-LO45 — Pipe fixed at 45° downward", asme: "6Gd" },
  "H-LO45 — Pipe at 45° upward": { label: "H-LO45 — Pipe fixed at 45° upward", asme: "6Gu" },
  "PA — Flat fillet weld": { label: "PA — Flat fillet weld", asme: "1F" },
  "PB — Horizontal/vertical fillet weld": { label: "PB — Horizontal/vertical fillet weld", asme: "2F" },
  "PD — Horizontal to overhead fillet": { label: "PD — Horizontal to overhead fillet", asme: "4F" },
  "PG — Downward fillet weld": { label: "PG — Downward fillet weld", asme: "3Fd" },
  "PF — Vertical up fillet weld": { label: "PF — Vertical up fillet weld", asme: "3Fu" },
  "PA — Rotating pipe fillet weld": { label: "PA — Rotating pipe fillet weld", asme: "1FR" },
  "PB — Fixed horizontal fillet": { label: "PB — Fixed horizontal fillet", asme: "5F" },
  "PJ — Horizontal falling fillet": { label: "PJ — Horizontal falling fillet", asme: "5Fd" },
  "PD — Vertical fillet position": { label: "PD — Vertical fillet position", asme: "4F" },
};

const SKILL_ITEM_DISPLAY: Partial<Record<SkillGroup, Record<string, string>>> = {
  "welding_process": {
    "SMAW":"Stick Welding (SMAW)","TIG":"TIG Welding (GTAW)","MIG/MAG":"MIG / MAG (GMAW)","FCAW":"Flux-Cored Arc Welding (FCAW)","SAW":"Submerged Arc Welding (SAW)","Laser welding":"Laser Welding","PAW":"Plasma Arc Welding (PAW)","Gas welding":"Gas Welding","Friction welding":"Friction Welding","Ultrasonic welding":"Ultrasonic Welding","Explosion welding":"Explosion Welding","Electron beam welding":"Electron Beam Welding","Cold welding":"Cold Welding","Resistance welding":"Resistance Welding","Spot welding":"Spot Welding","Seam welding":"Seam Welding","Robotics welding":"Robotics Welding","Cobots welding":"Cobots Welding","Plastic welding":"Plastic Welding","Underwater welding":"Under Water Welding"
  },
  "material": {
    "Carbon steel": "Carbon Steel",
    "Stainless steel": "Stainless Steel",
    "Aluminium": "Aluminum",
    "Nickel alloys": "Nickel Alloys"
  },
  "inspection_method": {
    "Pre-weld inspection": "Pre-Weld Inspection",
    "During-weld inspection": "During Weld Inspection",
    "Post-weld inspection": "Post-Weld Inspection",
    "Post-weld destructive testing": "Post-weld Destructive Testing",
    "Tensile testing": "Tensile Testing",
    "Bend testing": "Bend Testing",
    "Impact testing": "Impact Testing"
  }
};

export function skillDisplayLabel(group: SkillGroup, value: string, includeAsme = false) {
  const position = group === "welding_position" ? WELDING_POSITION_DISPLAY[value] : undefined;
  return position ? position.label + (includeAsme ? ` (ASME: ${position.asme})` : "") : SKILL_ITEM_DISPLAY[group]?.[value] ?? value;
}
