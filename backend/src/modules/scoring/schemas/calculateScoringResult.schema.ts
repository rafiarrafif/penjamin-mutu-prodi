import { z } from "zod";
export const calculateScoringResultSchema = z.object({
  operationType: z.literal("CREATE"),
  scoring_method_id: z.string().min(1),
  submission_id: z.string().min(1),
});
export type CalculateScoringResultInput = z.infer<
  typeof calculateScoringResultSchema
>;
