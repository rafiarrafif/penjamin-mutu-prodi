import { z } from "zod";
import { randomUUID } from "crypto";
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
export abstract class CurriculumDataController {
  static async courses({
    body,
    set,
  }: {
    body: unknown;
    set: { status?: number | string };
  }) {
    try {
      const input = read.parse(body);
      if (input.operationType === "READ")
        return successResponse(
          { set },
          {
            title: "Courses retrieved",
            description: "Active curriculum courses were retrieved.",
            data: await prisma.course.findMany({
              where: {
                deletedAt: null,
                ...(input.program_study_id
                  ? { programStudyId: input.program_study_id }
                  : {}),
              },
              orderBy: { code: "asc" },
            }),
          },
        );
    } catch (error) {
      return handleError(error, { set });
    }
  }
  static async learningOutcomes({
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
          title: "Learning outcomes retrieved",
          description: "Active learning outcomes were retrieved.",
          data: await prisma.learningOutcome.findMany({
            where: {
              ...(!input.program_study_id
                ? {}
                : { programStudyId: input.program_study_id }),
              ...(!input.period_id ? {} : { periodId: input.period_id }),
            },
            orderBy: { code: "asc" },
          }),
        },
      );
    } catch (error) {
      return handleError(error, { set });
    }
  }
}
