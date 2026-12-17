import { z } from "zod";

export const getSpecificCategorySchema = z.object({
  operationType: z.literal("READ"),
  category_code: z.string().trim().min(1).max(64),
});

export type GetSpecificCategoryInput = z.infer<
  typeof getSpecificCategorySchema
>;
