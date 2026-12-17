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
export abstract class AchievementTracerDataController {
  static async achievements({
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
          title: "Achievements retrieved",
          description: "Active student achievement records were retrieved.",
          data: await prisma.achievement.findMany({
            where: {
              deletedAt: null,
              ...(input.program_study_id
                ? { programStudyId: input.program_study_id }
                : {}),
            },
            orderBy: { achievedAt: "desc" },
          }),
        },
      );
    } catch (error) {
      return handleError(error, { set });
    }
  }
  static async tracer({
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
          title: "Tracer responses retrieved",
          description: "Active tracer response records were retrieved.",
          data: await prisma.tracerResponse.findMany({
            where: {
              deletedAt: null,
              ...(input.program_study_id
                ? { programStudyId: input.program_study_id }
                : {}),
            },
            orderBy: { alumniIdentifier: "asc" },
          }),
        },
      );
    } catch (error) {
      return handleError(error, { set });
    }
  }
  static async partnerships({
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
          title: "Partnerships retrieved",
          description: "Active partnership records were retrieved.",
          data: await prisma.partnership.findMany({
            where: {
              deletedAt: null,
              ...(input.program_study_id
                ? { programStudyId: input.program_study_id }
                : {}),
            },
            orderBy: { startDate: "desc" },
          }),
        },
      );
    } catch (error) {
      return handleError(error, { set });
    }
  }
}
