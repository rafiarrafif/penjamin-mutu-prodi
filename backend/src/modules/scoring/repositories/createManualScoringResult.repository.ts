import { prisma } from "../../../utils/prisma";

export abstract class CreateManualScoringResultRepository {
  static findMethod(id: string) {
    return prisma.scoringMethod.findFirst({
      where: { id, deletedAt: null },
      select: { id: true, dataRequirementObjectiveId: true },
    });
  }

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

  static findExisting(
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
      select: { accountIdAssigner: true, status: true },
    });
  }

  static async create(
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
      const row = await tx.scoringResult.create({
        data: {
          dataSubmissionId,
          scoringMethodId,
          periodId,
          accountIdAssigner: accountId,
          result,
          description,
          status: "finish",
          createdAt: now,
          updatedAt: now,
        },
      });
      await tx.actionLog.create({
        data: {
          id: crypto.randomUUID(),
          accountIdRelated: accountId,
          sessionIdRelated: sessionId,
          tableIdRelated: `${dataSubmissionId}:${scoringMethodId}:${periodId}`,
          tableName: "scoring_result",
          action: "create",
          description: "Created manual scoring result.",
          createdAt: now,
        },
      });
      return row;
    });
  }
}
