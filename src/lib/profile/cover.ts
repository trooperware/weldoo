export type CoverPosition = { x: number; y: number };
export function profileCoverEnabled() { return process.env.WELDOO_PROFILE_COVER_V23_ENABLED === "true"; }
export function profileCoverColumns(columns: string) {
  return columns + (profileCoverEnabled() ? ", cover_position_x, cover_position_y" : "");
}
export function savedCoverPosition(row?: { cover_position_x?: number; cover_position_y?: number } | null): CoverPosition {
  const safe = (value?: number) => typeof value === "number" && Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : 50;
  return { x: safe(row?.cover_position_x), y: safe(row?.cover_position_y) };
}
