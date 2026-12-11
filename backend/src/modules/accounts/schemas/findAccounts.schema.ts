import { z } from "zod";

export const findAccountsSchema = z.object({
  operationType: z.literal("READ"),
  search: z.string().trim().max(255),
  page: z
    .string()
    .max(255)
    .default("1")
    .refine((value) => /^[1-9]\d*$/.test(value), {
      message: "Page must be a positive integer.",
    }),
  limit: z.number().int().positive().default(50),
});

export type FindAccountsInput = z.infer<typeof findAccountsSchema>;
