import { z } from "zod";

export const getSubmissionHistorySchema = z.object({
  operationType: z.literal("READ"),
  data_requirement_id: z.string().min(1),
  period_id: z.string().min(1),
});

export type GetSubmissionHistoryInput = z.infer<
  typeof getSubmissionHistorySchema
>;
