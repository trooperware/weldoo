export function jobVisibilityEnabled(){return process.env.WELDOO_JOB_VISIBILITY_V23_ENABLED === "true";}
export function jobVisibilityColumns(){return jobVisibilityEnabled()?", hidden_previous_status":"";}
