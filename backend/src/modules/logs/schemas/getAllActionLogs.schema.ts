import { z } from "zod";

export const getAllActionLogsSchema = z.object({
  operationType: z.literal("READ"),
  table_name: z.string().trim().min(1).max(155).optional(),
  table_id_related: z.string().trim().min(1).max(155).optional(),
  account_id: z.string().uuid().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(500).default(10),
});

export type GetAllActionLogsInput = z.infer<typeof getAllActionLogsSchema>;
