import { z } from "zod";

export const createProgramStudySchema = z.object({
  operationType: z.literal("CREATE"),
  name: z.string().trim().min(1).max(255),
  slug: z.string().trim().min(1).max(255),
  sortname: z.string().trim().max(255).optional().nullable(),
  level: z.string().trim().length(2),
});

export type CreateProgramStudyInput = z.infer<typeof createProgramStudySchema>;
