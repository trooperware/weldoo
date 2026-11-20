import { z } from "zod";

export const createConnectionSchema = z.object({
  recipientProfileId: z.uuid(),
  message: z.string().trim().max(300).optional(),
});
export const updateConnectionSchema = z.object({ action: z.enum(["accept", "cancel", "reject"]) });
export const connectionIdSchema = z.uuid();
