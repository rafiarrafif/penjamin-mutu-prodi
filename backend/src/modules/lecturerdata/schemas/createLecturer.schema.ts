import { z } from "zod";
export const createLecturerSchema = z.object({
  operationType: z.literal("CREATE"),
  nidn: z.string().trim().max(32).optional(),
  nip: z.string().trim().max(32).optional(),
  full_name: z.string().trim().min(1).max(255),
  employment_status: z.string().trim().min(1).max(32),
  highest_degree: z.string().trim().max(32).optional(),
  functional_position: z.string().trim().max(64).optional(),
  academic_field: z.string().trim().max(255).optional(),
  program_study_id: z.string().uuid(),
  period_id: z.string().uuid(),
  source_submission_id: z.string().uuid(),
});
export type CreateLecturerInput = z.infer<typeof createLecturerSchema>;
