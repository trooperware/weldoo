import { featureEnabled } from "@/lib/features";
import {z} from 'zod';
export const APPLICANT_STAGES=['applied','reviewed','selected','discarded'] as const;
export type ApplicantStage=typeof APPLICANT_STAGES[number];
export const APPLICANT_STAGE_LABELS={applied:'Applied',reviewed:'Reviewed',selected:'Selected',discarded:'Discarded'};
export function jobApplicantsEnabled(){return featureEnabled("JOB_APPLICANTS_V23");}
export const applicantPageSchema=z.object({items:z.array(z.object({id:z.string().uuid(),applicant_profile_id:z.string().uuid(),created_at:z.string(),stage:z.enum(APPLICANT_STAGES),private_note:z.string(),review_updated_at:z.string().nullable(),display_name:z.string(),headline:z.string().nullable(),avatar_url:z.string().nullable()})).max(20),total:z.number().int().nonnegative(),counts:z.object({applied:z.number(),reviewed:z.number(),selected:z.number(),discarded:z.number()}),hasMore:z.boolean()});
export type ApplicantPage=z.infer<typeof applicantPageSchema>;
