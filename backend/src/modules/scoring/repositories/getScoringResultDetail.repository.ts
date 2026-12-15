import { prisma } from "../../../utils/prisma";
export abstract class GetScoringResultDetailRepository {
  static find(submissionId: string, methodId: string) {
    return prisma.scoringResult.findFirst({
      where: {
        dataSubmissionId: submissionId,
        scoringMethodId: methodId,
        scoringMethod: { deletedAt: null },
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
    });
  }
}
