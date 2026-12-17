import { z } from "zod";
export const listLecturersSchema = z.object({
  operationType: z.literal("READ"),
  program_study_id: z.string().uuid().optional(),
  period_id: z.string().uuid().optional(),
  employment_status: z.string().trim().max(32).optional(),
  highest_degree: z.string().trim().max(32).optional(),
  functional_position: z.string().trim().max(64).optional(),
});
export type ListLecturersInput = z.infer<typeof listLecturersSchema>;
