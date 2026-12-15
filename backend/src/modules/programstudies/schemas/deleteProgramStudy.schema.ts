import { z } from "zod";

export const deleteProgramStudySchema = z.object({
  operationType: z.literal("DELETE"),
  program_study_id: z.string().uuid(),
});

export type DeleteProgramStudyInput = z.infer<typeof deleteProgramStudySchema>;
