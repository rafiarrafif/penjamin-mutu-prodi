import { z } from "zod";
export const editRequirementColumnsSchema = z.object({
  operationType: z.literal("UPDATE"),
  data_requirement_id: z.string().min(1),
  file: z
    .file()
    .max(1024 * 1024)
    .refine(
      (file) => file.name.toLowerCase().endsWith(".csv"),
      "File must be a CSV",
    ),
});
export type EditRequirementColumnsInput = z.infer<
  typeof editRequirementColumnsSchema
>;
