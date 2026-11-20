import { z } from "zod";

const optionalField = (value: unknown) => value === null || value === undefined ? undefined : value;

export const businessTypesSchema = z.preprocess((value) => {
  if (value === null || value === undefined) return undefined;
  if (typeof value !== "string") return value;
  try { return JSON.parse(value); } catch { return value; }
}, z.array(z.enum(["manufacturer_producer", "distributor_wholesaler", "service_provider"]))
  .max(3).refine((items) => new Set(items).size === items.length, "Choose each business type only once.").optional());

export const organisationStatusSchema = z.preprocess(optionalField, z.enum(["none", "hiring"]).optional());
