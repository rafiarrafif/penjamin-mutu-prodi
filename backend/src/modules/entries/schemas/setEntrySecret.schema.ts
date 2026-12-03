import { z } from "zod";

export const setEntrySecretSchema = z.object({
  operationType: z.literal("UPDATE"),
  entry_id: z.string().min(1),
  is_secret: z.boolean(),
});

export type SetEntrySecretInput = z.infer<typeof setEntrySecretSchema>;
