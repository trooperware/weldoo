import { z } from "zod";

export const PROFILE_LANGUAGES = ["Afrikaans", "Albanian", "Arabic", "Basque", "Belarusian", "Bengali", "Bosnian", "Bulgarian", "Catalan", "Chinese (Simplified)", "Chinese (Traditional)", "Croatian", "Czech", "Danish", "Dutch", "English", "Estonian", "Finnish", "French", "Galician", "German", "Greek", "Gujarati", "Hebrew", "Hindi", "Hungarian", "Icelandic", "Indonesian", "Irish", "Italian", "Japanese", "Kannada", "Korean", "Latvian", "Lithuanian", "Macedonian", "Malay", "Maltese", "Marathi", "Norwegian", "Persian", "Polish", "Portuguese", "Punjabi", "Romanian", "Russian", "Serbian", "Slovak", "Slovenian", "Spanish", "Swahili", "Swedish", "Tamil", "Telugu", "Thai", "Turkish", "Ukrainian", "Urdu", "Vietnamese", "Welsh"] as const;

export const identitySchema = z.strictObject({
  firstName:z.string().trim().min(1).max(120), lastName:z.string().trim().max(120),
  headline:z.string().trim().max(180), company:z.string().trim().max(160), organisationId:z.uuid().nullable(),
  location:z.string().trim().max(160), years:z.number().int().min(0).max(100).nullable(),
  languages:z.array(z.enum(PROFILE_LANGUAGES)).max(60).refine(values=>new Set(values).size===values.length),
  email:z.union([z.literal(''),z.email().max(254)]), phone:z.string().trim().max(60),
  postalCode:z.string().trim().max(32), country:z.string().trim().max(160),
  birthday:z.union([z.literal(''),z.iso.date().refine(value=>value.startsWith('2000-'))]),
}).refine(value=>[value.firstName,value.lastName].filter(Boolean).join(' ').length<=120);
export type ProfessionalIdentity = z.infer<typeof identitySchema>;
