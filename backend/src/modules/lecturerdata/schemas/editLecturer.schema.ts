import { z } from "zod";
export const editLecturerSchema = z.object({
  operationType: z.literal("UPDATE"),
  lecturer_id: z.string().uuid(),
  nidn: z.string().trim().max(32).optional(),
  nip: z.string().trim().max(32).optional(),
  full_name: z.string().trim().min(1).max(255).optional(),
  employment_status: z.string().trim().min(1).max(32).optional(),
  highest_degree: z.string().trim().max(32).optional(),
  functional_position: z.string().trim().max(64).optional(),
  academic_field: z.string().trim().max(255).optional(),
});
export type EditLecturerInput = z.infer<typeof editLecturerSchema>;
