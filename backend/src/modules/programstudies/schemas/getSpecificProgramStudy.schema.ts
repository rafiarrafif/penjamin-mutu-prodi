import { z } from "zod";

export const getSpecificProgramStudySchema = z.object({
  operationType: z.literal("READ"),
  program_study_id: z.string().uuid(),
});

export type GetSpecificProgramStudyInput = z.infer<
  typeof getSpecificProgramStudySchema
>;
