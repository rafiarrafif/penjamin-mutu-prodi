import { z } from "zod";

export const restoreAccountSchema = z.object({
  operationType: z.literal("UPDATE"),
});

export const restoreAccountQuerySchema = z.object({
  id: z.string().uuid(),
});

export type RestoreAccountInput = z.infer<typeof restoreAccountSchema>;
export type RestoreAccountQuery = z.infer<typeof restoreAccountQuerySchema>;
