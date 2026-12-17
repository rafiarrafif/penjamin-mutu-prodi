import { z } from "zod";
export const getSpecificLecturerSchema = z.object({
  operationType: z.literal("READ"),
  lecturer_id: z.string().uuid(),
});
export type GetSpecificLecturerInput = z.infer<
  typeof getSpecificLecturerSchema
>;
