export const ACTIVITY_FILTERS = ["posts", "comments", "reactions", "saved"] as const;
export type ActivityFilter = (typeof ACTIVITY_FILTERS)[number];

export function parseActivitySelection(params: Record<string, string | string[] | undefined>) {
  const validFilter = params.filter === undefined || ACTIVITY_FILTERS.some((filter) => filter === params.filter);
  const filter: ActivityFilter = validFilter && params.filter ? params.filter as ActivityFilter : "posts";
  const page = params.page === undefined ? 1 : typeof params.page === "string" && /^\d+$/.test(params.page) ? Number(params.page) : NaN;
  return { filter, page: Number.isSafeInteger(page) && page >= 1 && page <= 100000 ? page : 1, invalid: !validFilter || !Number.isSafeInteger(page) || page < 1 || page > 100000 };
}

export function activityHref(filter: ActivityFilter, page = 1) {
  return `/activity?${new URLSearchParams({ filter, ...(page > 1 ? { page: String(page) } : {}) })}`;
}

