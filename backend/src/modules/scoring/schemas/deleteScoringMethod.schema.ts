import { z } from "zod";
export const deleteScoringMethodSchema = z.object({
  operationType: z.literal("DELETE"),
  scoring_method_id: z.string().min(1),
});
export type DeleteScoringMethodInput = z.infer<
  typeof deleteScoringMethodSchema
>;
