import { featureEnabled } from "@/lib/features";
export function feedRepostsEnabled() {
  return featureEnabled("FEED_REPOSTS_V23");
}
