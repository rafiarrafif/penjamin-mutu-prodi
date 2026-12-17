import { z } from "zod";

export const editProgramStudySchema = z.object({
  operationType: z.literal("UPDATE"),
  program_study_id: z.string().uuid(),
  name: z.string().trim().min(1).max(255).optional(),
  slug: z.string().trim().min(1).max(255).optional(),
  sortname: z.string().trim().max(255).nullable().optional(),
  level: z.string().trim().length(2).optional(),
});

export type EditProgramStudyInput = z.infer<typeof editProgramStudySchema>;
