import { z } from "zod";
export const deleteLecturerSchema = z.object({
  operationType: z.literal("DELETE"),
  lecturer_id: z.string().uuid(),
});
export type DeleteLecturerInput = z.infer<typeof deleteLecturerSchema>;
