import { z } from "zod";

export const purgeProgramStudySchema = z.object({
  operationType: z.literal("DELETE"),
  program_study_id: z.string().uuid(),
});

export type PurgeProgramStudyInput = z.infer<typeof purgeProgramStudySchema>;
