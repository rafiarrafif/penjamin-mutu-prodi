import { z } from "zod";
export const deleteRequirementColumnsSchema = z.object({
  operationType: z.literal("DELETE"),
  data_requirement_id: z.string().min(1),
});
export type DeleteRequirementColumnsInput = z.infer<
  typeof deleteRequirementColumnsSchema
>;
