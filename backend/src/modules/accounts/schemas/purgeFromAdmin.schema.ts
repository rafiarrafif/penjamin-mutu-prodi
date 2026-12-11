import { z } from "zod";

export const purgeFromAdminSchema = z.object({
  operationType: z.literal("DELETE"),
  account_id: z.string().uuid(),
});

export type PurgeFromAdminInput = z.infer<typeof purgeFromAdminSchema>;
