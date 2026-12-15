import { z } from "zod";
export const getScoringResultDetailSchema = z.object({
  operationType: z.literal("READ"),
  submission_id: z.string().min(1),
  scoring_method_id: z.string().min(1),
});
export type GetScoringResultDetailInput = z.infer<
  typeof getScoringResultDetailSchema
>;
