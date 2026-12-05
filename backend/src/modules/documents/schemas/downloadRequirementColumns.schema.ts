import { z } from "zod";

export const downloadRequirementColumnsSchema = z.object({
  operationType: z.literal("READ"),
  data_requirement_id: z.string().min(1),
});

export type DownloadRequirementColumnsInput = z.infer<
  typeof downloadRequirementColumnsSchema
>;
