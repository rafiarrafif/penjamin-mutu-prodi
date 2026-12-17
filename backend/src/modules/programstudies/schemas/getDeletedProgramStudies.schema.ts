import { z } from "zod";

export const getDeletedProgramStudiesSchema = z.object({
  operationType: z.literal("READ"),
  name: z.string().trim().min(1).max(255).optional(),
  slug: z.string().trim().min(1).max(255).optional(),
  sortname: z.string().trim().min(1).max(255).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(500).default(10),
});

export type GetDeletedProgramStudiesInput = z.infer<
  typeof getDeletedProgramStudiesSchema
>;
