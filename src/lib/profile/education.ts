import { z } from "zod";
export const educationEntrySchema = z.object({degree:z.string().trim().max(160),institution:z.string().trim().max(160),period:z.string().trim().max(120)}).strict();
export const educationSchema = z.array(educationEntrySchema).max(50);
export type EducationEntry = z.infer<typeof educationEntrySchema>;
export function profileEducationEnabled(){ return process.env.WELDOO_PROFILE_EDUCATION_V23_ENABLED === "true"; }
export function profileEducationColumns(columns:string){ return columns+(profileEducationEnabled()?", education_entries":""); }
