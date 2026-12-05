import { z } from "zod";
export const editScoringMethodSchema = z
  .object({
    operationType: z.literal("UPDATE"),
    scoring_method_id: z.string().min(1),
    name: z.string().trim().min(1).max(255).optional(),
    formula: z.string().max(2000).optional(),
    success_rate: z.number().min(0).max(999.99).nullable().optional(),
    description: z.string().max(255).nullable().optional(),
  })
  .refine(
    (v) =>
      v.name !== undefined ||
      v.formula !== undefined ||
      v.success_rate !== undefined ||
      v.description !== undefined,
    "At least one field must be provided.",
  )
  .refine(
    (v) =>
      v.success_rate == null ||
      Math.abs(v.success_rate * 100 - Math.round(v.success_rate * 100)) < 1e-8,
    "success_rate must have at most 2 decimals",
  );
export type EditScoringMethodInput = z.infer<typeof editScoringMethodSchema>;
