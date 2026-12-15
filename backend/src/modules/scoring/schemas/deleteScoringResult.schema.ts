import { z } from "zod";

export const deleteScoringResultSchema = z.object({
  operationType: z.literal("DELETE"),
  data_submission_id: z.string().uuid(),
  scoring_method_id: z.string().uuid(),
  period_id: z.string().uuid(),
});

export type DeleteScoringResultInput = z.infer<
  typeof deleteScoringResultSchema
>;
