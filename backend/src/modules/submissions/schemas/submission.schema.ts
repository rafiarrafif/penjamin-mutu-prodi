import { z } from "zod";
export const createMiniworldSubmissionSchema = z.object({
  operationType: z.literal("CREATE"),
  program_study_id: z.string().uuid(),
  period_id: z.string().uuid(),
  category_code: z.string().trim().min(1).max(64),
  requirement_code: z.string().trim().min(1).max(64),
  submission_type: z.enum(["DOCUMENT", "TABLE", "CATEGORY_RECORD"]),
  proof_link: z.string().trim().max(255).optional(),
  is_public: z.boolean().optional(),
});
export const listMiniworldSubmissionsSchema = z
  .object({
    operationType: z.literal("READ"),
    program_study_id: z.string().uuid().optional(),
    period_id: z.string().uuid().optional(),
    category_code: z.string().trim().max(64).optional(),
    requirement_code: z.string().trim().max(64).optional(),
    status: z.enum(["hold", "accept", "reject", "revision"]).optional(),
  })
  .passthrough();
