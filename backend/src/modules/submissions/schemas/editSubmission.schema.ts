import { z } from "zod";

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;

export const editSubmissionSchema = z.object({
  operationType: z.literal("UPDATE"),
  submission_id: z.string().min(1),
  file: z.file().max(MAX_FILE_SIZE_BYTES).optional(),
  is_secret: z
    .preprocess((value) => {
      if (value === "true") return true;
      if (value === "false") return false;
      return value;
    }, z.boolean())
    .optional(),
  is_public: z
    .preprocess((value) => {
      if (value === "true") return true;
      if (value === "false") return false;
      return value;
    }, z.boolean())
    .optional(),
  proof_link: z
    .string()
    .trim()
    .max(255)
    .or(z.literal(""))
    .transform((value) => (value === "" ? null : value))
    .nullable()
    .optional(),
});

export type EditSubmissionInput = z.infer<typeof editSubmissionSchema>;
