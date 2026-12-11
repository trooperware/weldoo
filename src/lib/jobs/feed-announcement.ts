import { featureEnabled } from "@/lib/features";
export function jobFeedAnnouncementEnabled(){return featureEnabled("JOB_FEED_V23");}
