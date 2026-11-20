export function jobDeadlinePassed(value: string | Date | null | undefined, today = new Date().toISOString().slice(0,10)) {
  if (!value) return false;
  const day = value instanceof Date ? value.toISOString().slice(0,10) : value.slice(0,10);
  return day < today;
}
