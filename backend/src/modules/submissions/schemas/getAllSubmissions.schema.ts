import { z } from "zod";

export const getAllSubmissionsSchema = z.object({
  operationType: z.literal("READ"),
  data_requirement_id: z.string().min(1).optional(),
  period_id: z.string().min(1).optional(),
  status: z.enum(["hold", "accept", "reject", "revision"]).optional(),
});

export type GetAllSubmissionsInput = z.infer<typeof getAllSubmissionsSchema>;
