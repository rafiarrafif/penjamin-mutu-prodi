import { prisma } from "../../../utils/prisma";
export abstract class CalculateScoringResultRepository {
  static findMethod(id: string) {
    return prisma.scoringMethod.findFirst({
      where: { id, deletedAt: null },
      select: { id: true, dataRequirementObjectiveId: true },
    });
  }
  static findResult(submissionId: string, methodId: string) {
    return prisma.scoringResult.findFirst({
      where: { dataSubmissionId: submissionId, scoringMethodId: methodId },
      select: {
        status: true,
        periodId: true,
        accountIdAssigner: true,
      },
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
        dataEntry: { select: { id: true, fileType: true, isSecret: true } },
      },
    });
  }
  static async start(
    submissionId: string,
    methodId: string,
    submissionPeriodId: string,
    accountId: string,
    sessionId: string,
  ) {
    return prisma.$transaction(async (tx) => {
      const existing = await tx.scoringResult.findFirst({
        where: { dataSubmissionId: submissionId, scoringMethodId: methodId },
        select: { status: true },
      });
      if (existing) {
        if (existing.status === "loading")
          throw Object.assign(new Error("A scoring job is already running."), {
            statusCode: 409,
          });
        const updated = await tx.scoringResult.updateMany({
          where: {
            dataSubmissionId: submissionId,
            scoringMethodId: methodId,
            status: { not: "loading" },
          },
          data: { status: "loading", result: null, updatedAt: new Date() },
        });
        if (updated.count !== 1)
          throw Object.assign(new Error("A scoring job is already running."), {
            statusCode: 409,
          });
        await tx.actionLog.create({
          data: {
            id: crypto.randomUUID(),
            accountIdRelated: accountId,
            sessionIdRelated: sessionId,
            tableIdRelated: `${submissionId}:${methodId}`,
            tableName: "scoring_result",
            action: "update",
            description: "Reset scoring result and started a new job.",
            createdAt: new Date(),
          },
        });
        return "update" as const;
      }
      const now = new Date();
      await tx.scoringResult.create({
        data: {
          dataSubmissionId: submissionId,
          scoringMethodId: methodId,
          periodId: submissionPeriodId,
          result: null,
          status: "loading",
          createdAt: now,
          updatedAt: now,
        },
      });
      await tx.actionLog.create({
        data: {
          id: crypto.randomUUID(),
          accountIdRelated: accountId,
          sessionIdRelated: sessionId,
          tableIdRelated: `${submissionId}:${methodId}`,
          tableName: "scoring_result",
          action: "create",
          description: "Started scoring job.",
          createdAt: now,
        },
      });
      return "create" as const;
    });
  }
}
