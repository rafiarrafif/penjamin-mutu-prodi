import { z } from "zod";

export const getAllCategoriesSchema = z.object({
  operationType: z.literal("READ"),
});

export type GetAllCategoriesInput = z.infer<typeof getAllCategoriesSchema>;
