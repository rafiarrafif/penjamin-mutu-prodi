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
export abstract class PublicationDataController {
  static async publications({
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
          title: "Publications retrieved",
          description: "Active publication records were retrieved.",
          data: await prisma.publication.findMany({
            where: {
              deletedAt: null,
              ...(input.program_study_id
                ? { programStudyId: input.program_study_id }
                : {}),
            },
            include: { citations: true },
            orderBy: { publishedAt: "desc" },
          }),
        },
      );
    } catch (error) {
      return handleError(error, { set });
    }
  }
  static async ipOutputs({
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
          title: "IP outputs retrieved",
          description:
            "Active intellectual-property output records were retrieved.",
          data: await prisma.ipOutput.findMany({
            where: {
              deletedAt: null,
              ...(input.program_study_id
                ? { programStudyId: input.program_study_id }
                : {}),
            },
            orderBy: { title: "asc" },
          }),
        },
      );
    } catch (error) {
      return handleError(error, { set });
    }
  }
}
