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
export abstract class CommunityServiceDataController {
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
          title: "Community service projects retrieved",
          description: "Active PkM projects were retrieved.",
          data: await prisma.communityService.findMany({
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
      z.object({ operationType: z.literal("READ") }).parse(body);
      return successResponse(
        { set },
        {
          title: "PkM students retrieved",
          description: "Community-service participant rows were retrieved.",
          data: await prisma.communityServiceStudent.findMany({
            orderBy: { studentIdentifier: "asc" },
          }),
        },
      );
    } catch (error) {
      return handleError(error, { set });
    }
  }
}
