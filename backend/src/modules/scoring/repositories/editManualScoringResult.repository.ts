import { prisma } from "../../../utils/prisma";

export abstract class EditManualScoringResultRepository {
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
    });
  }

  static async update(
    dataSubmissionId: string,
    scoringMethodId: string,
    periodId: string,
    result: string,
    description: string | null | undefined,
    accountId: string,
    sessionId: string,
  ) {
    const now = new Date();
    return prisma.$transaction(async (tx) => {
      const row = await tx.scoringResult.update({
        where: {
          dataSubmissionId_scoringMethodId_periodId: {
            dataSubmissionId,
            scoringMethodId,
            periodId,
          },
        },
        data: { result, status: "finish", updatedAt: now, description },
      });
      await tx.actionLog.create({
        data: {
          id: crypto.randomUUID(),
          accountIdRelated: accountId,
          sessionIdRelated: sessionId,
          tableIdRelated: `${dataSubmissionId}:${scoringMethodId}:${periodId}`,
          tableName: "scoring_result",
          action: "update",
          description: "Updated manual scoring result.",
          createdAt: now,
        },
      });
      return row;
    });
  }
}
