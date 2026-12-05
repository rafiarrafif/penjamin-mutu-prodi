import { z } from "zod";
export const abortScoringResultSchema = z.object({
  operationType: z.literal("UPDATE"),
  scoring_method_id: z.string().min(1),
  submission_id: z.string().min(1),
});
