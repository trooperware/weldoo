// Use the serialized feed snapshot so server and first client render agree.
export function formatPostDate(value: string, renderedAt: number) {
  const createdAt = new Date(value);
  if (!Number.isFinite(createdAt.getTime())) return "Date unavailable";
  const minutes = Math.max(0, Math.floor((renderedAt - createdAt.getTime()) / 60000));
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days}d ago`;
  return new Intl.DateTimeFormat("en", {
    day: "numeric", month: "short", timeZone: "UTC",
    ...(days >= 365 ? { year: "numeric" as const } : {}),
  }).format(createdAt);
}
