import { z } from "zod";

export const getSpecificRequirementSchema = z.object({
  operationType: z.literal("READ"),
  requirement_code: z.string().trim().min(1).max(64),
});

export type GetSpecificRequirementInput = z.infer<
  typeof getSpecificRequirementSchema
>;
