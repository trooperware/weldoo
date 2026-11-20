import type { NetworkDirectoryFilters } from "@/lib/network/queries";
import { networkFilterEntries } from "@/lib/network/filters";

export function getNetworkHref(filters: NetworkDirectoryFilters, page = 1) {
  const params = new URLSearchParams(networkFilterEntries(filters));
  if (page > 1) params.set("page", String(page));

  const query = params.toString();
  return query ? `/network?${query}` : "/network";
}
