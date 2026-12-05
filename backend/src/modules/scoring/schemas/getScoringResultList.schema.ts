import { z } from "zod";
export const getScoringResultListSchema = z.object({
  operationType: z.literal("READ"),
  submission_id: z.string().optional(),
  scoring_method_id: z.string().optional(),
  data_requirement_id: z.string().optional(),
  status: z.enum(["loading", "finished", "failed"]).optional(),
});
export type GetScoringResultListInput = z.infer<
  typeof getScoringResultListSchema
>;
