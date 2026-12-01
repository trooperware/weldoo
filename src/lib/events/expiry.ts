/** End timestamps are exclusive; undated events remain discoverable. */
export function hasEventEnded(event: { starts_at: string | null; ends_at: string | null }, now = Date.now()) {
  const end = event.ends_at || event.starts_at;
  return end !== null && Number.isFinite(Date.parse(end)) && Date.parse(end) <= now;
}
