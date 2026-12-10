import { z } from "zod";

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;

export const createSubmissionSchema = z.object({
  operationType: z.literal("CREATE"),
  data_requirement_id: z.string().min(1),
  period_id: z.string().min(1),
  file: z.file().max(MAX_FILE_SIZE_BYTES),
  is_secret: z
    .preprocess((value) => {
      if (value === "true") return true;
      if (value === "false") return false;
      return value;
    }, z.boolean())
    .default(false),
  is_public: z
    .preprocess((value) => {
      if (value === "true") return true;
      if (value === "false") return false;
      return value;
    }, z.boolean())
    .optional()
    .default(false),
});

export type CreateSubmissionInput = z.infer<typeof createSubmissionSchema>;
