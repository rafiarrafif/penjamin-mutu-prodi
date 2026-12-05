import { z } from "zod";

export const getRequirementColumnListSchema = z.object({
  operationType: z.literal("READ"),
  data_requirement_id: z.string().min(1),
});
export type GetRequirementColumnListInput = z.infer<
  typeof getRequirementColumnListSchema
>;
