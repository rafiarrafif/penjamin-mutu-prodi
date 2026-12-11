import { prisma } from "../../../utils/prisma";

export abstract class DeleteSubmissionRepository {
  static findById(submissionId: string) {
    return prisma.dataSubmission.findFirst({
      where: { id: submissionId, deletedAt: null },
      select: {
        id: true,
        dataRequirementId: true,
        status: true,
        dataEntry: { select: { id: true, storagePath: true } },
      },
    });
  }

  static async softDelete(
    submissionId: string,
    accountId: string,
    sessionId: string,
  ) {
    return prisma.$transaction(async (tx) => {
      const now = new Date();
      const submission = await tx.dataSubmission.update({
        where: { id: submissionId },
        data: { deletedAt: now, updatedAt: now },
        select: { id: true },
      });

      const entry = await tx.dataEntry.findUnique({
        where: { submissionId },
        select: { id: true, storagePath: true },
      });
      if (entry) {
        await tx.dataEntry.delete({ where: { submissionId } });
      }

      await tx.actionLog.create({
        data: {
          id: crypto.randomUUID(),
          accountIdRelated: accountId,
          sessionIdRelated: sessionId,
          tableIdRelated: submissionId,
          tableName: "data_submissions",
          action: "delete",
          description: `Soft deleted submission "${submissionId}".`,
          createdAt: now,
        },
      });

      return {
        id: submission.id,
        entry_id: entry?.id ?? null,
        storage_path: entry?.storagePath ?? null,
      };
    });
  }

  static findCreatorId(submissionId: string) {
    return prisma.actionLog.findFirst({
      where: {
        tableName: "data_submissions",
        tableIdRelated: submissionId,
        action: "create",
      },
      select: { accountIdRelated: true },
      orderBy: { createdAt: "desc" },
    });
  }
}
