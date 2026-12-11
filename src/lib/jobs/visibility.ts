import { featureEnabled } from "@/lib/features";
export function jobVisibilityEnabled(){return featureEnabled("JOB_VISIBILITY_V23");}
export function jobVisibilityColumns(){return jobVisibilityEnabled()?", hidden_previous_status":"";}
