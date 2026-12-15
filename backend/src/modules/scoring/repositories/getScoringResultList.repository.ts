import { prisma } from "../../../utils/prisma";
import type { GetScoringResultListInput } from "../schemas/getScoringResultList.schema";
export abstract class GetScoringResultListRepository {
  static findAll(input: GetScoringResultListInput) {
    return prisma.scoringResult.findMany({
      where: {
        ...(input.submission_id
          ? { dataSubmissionId: input.submission_id }
          : {}),
        ...(input.scoring_method_id
          ? { scoringMethodId: input.scoring_method_id }
          : {}),
        ...(input.status ? { status: input.status } : {}),
        scoringMethod: {
          deletedAt: null,
          ...(input.data_requirement_id
            ? { dataRequirementObjectiveId: input.data_requirement_id }
            : {}),
        },
        dataSubmission: { deletedAt: null },
      },
      include: {
        scoringMethod: { select: { id: true, name: true, successRate: true } },
        dataSubmission: {
          select: {
            id: true,
            dataRequirementId: true,
            periodId: true,
            status: true,
            dataEntry: { select: { isSecret: true } },
          },
        },
      },
      orderBy: { updatedAt: "desc" },
    });
  }
}
