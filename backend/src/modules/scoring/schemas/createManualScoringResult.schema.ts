import { z } from "zod";

export const createManualScoringResultSchema = z.object({
  operationType: z.literal("CREATE"),
  data_submission_id: z.string().uuid(),
  scoring_method_id: z.string().uuid(),
  period_id: z.string().uuid(),
  result: z.string().trim().min(1).max(255),
  description: z.string().trim().max(500).nullable().optional(),
});

export type CreateManualScoringResultInput = z.infer<
  typeof createManualScoringResultSchema
>;
