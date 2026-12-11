import { featureEnabled } from "@/lib/features";
import { z } from "zod";
export const experienceEntrySchema = z.object({ role:z.string().trim().max(160), company:z.string().trim().max(160), period:z.string().trim().max(120), description:z.string().transform(value=>value.replace(/\r\n?/g,"\n")).pipe(z.string().trim().max(4000)) }).strict();
export const experienceSchema = z.array(experienceEntrySchema).max(50);
export type ExperienceEntry = z.infer<typeof experienceEntrySchema>;
export function profileExperienceEnabled(){ return featureEnabled("PROFILE_EXPERIENCE_V23"); }
export function profileExperienceColumns(columns:string){ return columns+(profileExperienceEnabled()?", experience_entries":""); }
