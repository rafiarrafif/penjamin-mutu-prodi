import { z } from "zod";

export const getAllRequirementsSchema = z.object({
  operationType: z.literal("READ"),
  category_code: z.string().trim().min(1).max(64).optional(),
  is_active: z.boolean().optional(),
});

export type GetAllRequirementsInput = z.infer<typeof getAllRequirementsSchema>;
