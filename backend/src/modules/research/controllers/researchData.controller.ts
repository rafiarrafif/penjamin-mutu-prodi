import { z } from "zod";
import { handleError } from "../../../helper/errorHandler";
import { successResponse } from "../../../helper/response";
import { prisma } from "../../../utils/prisma";
const read = z
  .object({
    operationType: z.literal("READ"),
    program_study_id: z.string().uuid().optional(),
    period_id: z.string().uuid().optional(),
  })
  .passthrough();
export abstract class ResearchDataController {
  static async projects({
    body,
    set,
  }: {
    body: unknown;
    set: { status?: number | string };
  }) {
    try {
      const input = read.parse(body);
      return successResponse(
        { set },
        {
          title: "Research projects retrieved",
          description: "Active research projects were retrieved.",
          data: await prisma.research.findMany({
            where: {
              deletedAt: null,
              ...(input.program_study_id
                ? { programStudyId: input.program_study_id }
                : {}),
            },
            include: { students: true },
            orderBy: { year: "desc" },
          }),
        },
      );
    } catch (error) {
      return handleError(error, { set });
    }
  }
  static async students({
    body,
    set,
  }: {
    body: unknown;
    set: { status?: number | string };
  }) {
    try {
      const input = z
        .object({ operationType: z.literal("READ") })
        .passthrough()
        .parse(body);
      return successResponse(
        { set },
        {
          title: "Research students retrieved",
          description: "Research student participation rows were retrieved.",
          data: await prisma.researchStudent.findMany({
            orderBy: { studentIdentifier: "asc" },
          }),
        },
      );
    } catch (error) {
      return handleError(error, { set });
    }
  }
}
