import { prisma } from "../../../utils/prisma";
export abstract class AbortScoringResultRepository {
  static find(submissionId: string, methodId: string) {
    return prisma.scoringResult.findFirst({
      where: { dataSubmissionId: submissionId, scoringMethodId: methodId },
      select: {
        status: true,
        dataSubmission: {
          select: { dataRequirementId: true },
        },
        scoringMethod: {
          select: { dataRequirementObjectiveId: true },
        },
      },
    });
  }
  static abort(
    submissionId: string,
    methodId: string,
    accountId: string,
    sessionId: string,
  ) {
    return prisma.$transaction(async (tx) => {
      const updated = await tx.scoringResult.updateMany({
        where: {
          dataSubmissionId: submissionId,
          scoringMethodId: methodId,
          status: "loading",
        },
        data: { status: "failed", result: null, updatedAt: new Date() },
      });
      if (updated.count === 1)
        await tx.actionLog.create({
          data: {
            id: crypto.randomUUID(),
            accountIdRelated: accountId,
            sessionIdRelated: sessionId,
            tableIdRelated: `${submissionId}:${methodId}`,
            tableName: "scoring_result",
            action: "update",
            description: "Scoring aborted",
            createdAt: new Date(),
          },
        });
      return updated;
    });
  }
}
