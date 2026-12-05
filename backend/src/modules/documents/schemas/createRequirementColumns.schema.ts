import { z } from "zod";
export const createRequirementColumnsSchema = z.object({
  operationType: z.literal("CREATE"),
  data_requirement_id: z.string().min(1),
  file: z
    .file()
    .max(1024 * 1024)
    .refine(
      (file) => file.name.toLowerCase().endsWith(".csv"),
      "File must be a CSV",
    ),
});
export type CreateRequirementColumnsInput = z.infer<
  typeof createRequirementColumnsSchema
>;
