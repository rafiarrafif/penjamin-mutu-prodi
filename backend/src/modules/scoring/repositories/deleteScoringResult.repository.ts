import { prisma } from "../../../utils/prisma";

export abstract class DeleteScoringResultRepository {
  static findSubmission(id: string) {
    return prisma.dataSubmission.findFirst({
      where: { id, deletedAt: null },
      select: {
        id: true,
        status: true,
        dataRequirementId: true,
        periodId: true,
      },
    });
  }

  static findMethod(id: string) {
    return prisma.scoringMethod.findFirst({
      where: { id, deletedAt: null },
      select: { id: true, dataRequirementObjectiveId: true },
    });
  }

  static findResult(
    dataSubmissionId: string,
    scoringMethodId: string,
    periodId: string,
  ) {
    return prisma.scoringResult.findUnique({
      where: {
        dataSubmissionId_scoringMethodId_periodId: {
          dataSubmissionId,
          scoringMethodId,
          periodId,
        },
      },
      select: { accountIdAssigner: true },
    });
  }

  static async delete(
    dataSubmissionId: string,
    scoringMethodId: string,
    periodId: string,
    accountId: string,
    sessionId: string,
  ) {
    const now = new Date();
    return prisma.$transaction(async (tx) => {
      const row = await tx.scoringResult.delete({
        where: {
          dataSubmissionId_scoringMethodId_periodId: {
            dataSubmissionId,
            scoringMethodId,
            periodId,
          },
        },
      });
      await tx.actionLog.create({
        data: {
          id: crypto.randomUUID(),
          accountIdRelated: accountId,
          sessionIdRelated: sessionId,
          tableIdRelated: `${dataSubmissionId}:${scoringMethodId}:${periodId}`,
          tableName: "scoring_result",
          action: "delete",
          description: "Deleted scoring result.",
          createdAt: now,
        },
      });
      return row;
    });
  }
}
