import { z } from "zod";

export const deleteSubmissionSchema = z.object({
  operationType: z.literal("DELETE"),
  submission_id: z.string().min(1),
});

export type DeleteSubmissionInput = z.infer<typeof deleteSubmissionSchema>;
