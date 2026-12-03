import { z } from "zod";

export const reviewSubmissionSchema = z
  .object({
    operationType: z.literal("UPDATE"),
    submission_id: z.string().min(1),
    status: z.enum(["accept", "reject", "revision"]),
    reviewer_message: z.string().max(255).optional(),
  })
  .refine(
    (input) =>
      !["reject", "revision"].includes(input.status) ||
      Boolean(input.reviewer_message?.trim()),
    {
      path: ["reviewer_message"],
      message:
        "A reviewer message is required for reject and revision statuses.",
    },
  );

export type ReviewSubmissionInput = z.infer<typeof reviewSubmissionSchema>;
