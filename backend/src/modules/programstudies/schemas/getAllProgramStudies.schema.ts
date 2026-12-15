import { z } from "zod";

export const getAllProgramStudiesSchema = z.object({
  operationType: z.literal("READ"),
  name: z.string().trim().min(1).max(255).optional(),
  slug: z.string().trim().min(1).max(255).optional(),
  sortname: z.string().trim().min(1).max(255).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(500).default(10),
});

export type GetAllProgramStudiesInput = z.infer<
  typeof getAllProgramStudiesSchema
>;
