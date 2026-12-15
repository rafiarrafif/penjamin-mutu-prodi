import { z } from "zod";
export const getScoringMethodListSchema = z.object({
  operationType: z.literal("READ"),
  data_requirements_objective: z.string().optional(),
});
export type GetScoringMethodListInput = z.infer<
  typeof getScoringMethodListSchema
>;
