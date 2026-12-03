import { z } from "zod";

export const downloadEntrySchema = z.object({
  operationType: z.literal("READ"),
  entry_id: z.string().min(1),
});

export type DownloadEntryInput = z.infer<typeof downloadEntrySchema>;
