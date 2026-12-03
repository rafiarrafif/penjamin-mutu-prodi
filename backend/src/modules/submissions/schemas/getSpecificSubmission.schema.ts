import { z } from "zod";

export const getSpecificSubmissionSchema = z.object({
  operationType: z.literal("READ"),
  submission_id: z.string().min(1),
});

export type GetSpecificSubmissionInput = z.infer<
  typeof getSpecificSubmissionSchema
>;
