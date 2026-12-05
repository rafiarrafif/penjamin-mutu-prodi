import { z } from "zod";
export const createScoringMethodSchema = z
  .object({
    operationType: z.literal("CREATE"),
    data_requirements_objective: z.string().min(1),
    name: z.string().trim().min(1).max(255),
    formula: z.string().max(2000),
    success_rate: z.number().min(0).max(999.99).nullable().optional(),
    description: z.string().max(255).nullable().optional(),
  })
  .refine(
    (v) =>
      v.success_rate == null ||
      Math.abs(v.success_rate * 100 - Math.round(v.success_rate * 100)) < 1e-8,
    "success_rate must have at most 2 decimals",
  );
export type CreateScoringMethodInput = z.infer<
  typeof createScoringMethodSchema
>;
