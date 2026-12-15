import { z } from "zod";
export const getScoringMethodDetailSchema = z.object({
  operationType: z.literal("READ"),
  scoring_method_id: z.string().min(1),
});
export type GetScoringMethodDetailInput = z.infer<
  typeof getScoringMethodDetailSchema
>;
