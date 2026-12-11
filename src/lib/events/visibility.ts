import { featureEnabled } from "@/lib/features";
export function eventVisibilityEnabled(){return featureEnabled("EVENT_VISIBILITY_V23");}
