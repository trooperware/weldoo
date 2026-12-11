import { featureEnabled } from "@/lib/features";
import { identitySchema } from "./identity";
import { z } from 'zod';
import { PROFESSIONAL_ROLES, SKILL_GROUPS } from '@/lib/constants/profile-skills';
import { skillDeclarationsSchema } from '@/lib/validators/professional-profile';
export const PROFILE_PRODUCTS=['Welding Consumables','Welding Equipment','Cutting','Heating','Safety'] as const;
export const profileSectionsEnabled=()=>featureEnabled("PROFILE_SECTIONS_V23");
export const profileSectionSchema=z.discriminatedUnion('section',[
 z.object({section:z.literal('identity'),payload:identitySchema}),
 z.object({section:z.literal('about'),payload:z.strictObject({bio:z.string().trim().max(3000)})}),
 z.object({section:z.literal('header'),payload:z.object({displayName:z.string().trim().min(2).max(120),headline:z.string().trim().max(180),company:z.string().trim().max(160),location:z.string().trim().max(160),bio:z.string().trim().max(3000)}).strict()}),
 z.object({section:z.literal('roles'),payload:z.object({roles:z.array(z.enum(PROFESSIONAL_ROLES.map(r=>r.value))).max(10).refine(v=>new Set(v).size===v.length)}).strict()}),
 z.object({section:z.literal('skills'),payload:z.object({group:z.enum(SKILL_GROUPS),entries:skillDeclarationsSchema}).strict().refine(v=>v.entries.every(e=>e.group===v.group))}),
 z.object({section:z.literal('products'),payload:z.object({products:z.array(z.enum(PROFILE_PRODUCTS)).max(5).refine(v=>new Set(v).size===v.length)}).strict()})
]);
