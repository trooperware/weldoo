import { featureEnabled } from "@/lib/features";
import { z } from "zod";
import { BUSINESS_TYPES } from "@/lib/constants/organisation-profile";
export function organisationSectionsEnabled() { return featureEnabled("ORGANISATION_SECTIONS_V23"); }
export const organisationFieldsSchema = z.object({
 name: z.string().trim().min(2, "Enter an organisation name with at least 2 characters.").max(160),
 sector: z.string().trim().max(160),
 location: z.string().trim().max(160),
 website: z.string().trim().max(2048).refine(value => !value || (() => { try { const url = new URL(value); return ["https:", "http:"].includes(url.protocol) && !url.username && !url.password; } catch { return false; } })(), "Enter an http or https website."),
 description: z.string().max(4000),
}).strict();
const businessTypes = z.array(z.enum(BUSINESS_TYPES.map(item => item.value))).max(3).refine(items => new Set(items).size === items.length);
export const organisationSectionSchema = z.discriminatedUnion("section", [
 z.object({section:z.literal("header"),payload:organisationFieldsSchema.extend({businessTypes})}).strict(),
 z.object({section:z.literal("about"),payload:organisationFieldsSchema}).strict(),
]);
export type OrganisationEditorValues = z.infer<typeof organisationFieldsSchema> & {businessTypes:string[]};
