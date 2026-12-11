import { z } from "zod";

export const getDeletedAccountsSchema = z.object({
  operationType: z.literal("READ"),
  email: z.string().trim().min(1).max(255).optional(),
  name: z.string().trim().min(1).max(255).optional(),
  nip: z.string().trim().min(1).max(18).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(500).default(10),
});

export type GetDeletedAccountsInput = z.infer<typeof getDeletedAccountsSchema>;
