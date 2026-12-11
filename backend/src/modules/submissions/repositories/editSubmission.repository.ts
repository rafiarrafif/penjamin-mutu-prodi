import { prisma } from "../../../utils/prisma";

export abstract class EditSubmissionRepository {
  static findById(submissionId: string) {
    return prisma.dataSubmission.findFirst({
      where: { id: submissionId, deletedAt: null },
      select: {
        id: true,
        dataRequirementId: true,
        status: true,
        dataEntry: {
          select: {
            id: true,
            fileName: true,
            fileType: true,
            fileSizeBytes: true,
            storagePath: true,
            isSecret: true,
          },
        },
      },
    });
  }

  static async update(
    submissionId: string,
    accountId: string,
    sessionId: string,
    input: {
      isSecret?: boolean;
      isPublic?: boolean;
      fileName?: string;
      fileType?: string;
      fileSizeBytes?: number;
      storagePath?: string;
      proofLink?: string | null;
    },
  ) {
    return prisma.$transaction(async (tx) => {
      const now = new Date();
      const submission = await tx.dataSubmission.update({
        where: { id: submissionId },
        data: {
          status: "hold",
          reviewerMessage: null,
          reviewedAt: null,
          updatedAt: now,
          ...(input.isPublic !== undefined ? { isPublic: input.isPublic } : {}),
          ...(input.proofLink !== undefined
            ? { proofLink: input.proofLink }
            : {}),
        },
        select: {
          id: true,
          dataRequirementId: true,
          periodId: true,
          status: true,
          reviewerMessage: true,
          reviewedAt: true,
          createdAt: true,
          updatedAt: true,
          isPublic: true,
          proofLink: true,
        },
      });

      const entry = await tx.dataEntry.update({
        where: { submissionId },
        data: {
          ...(input.isSecret !== undefined ? { isSecret: input.isSecret } : {}),
          ...(input.fileName !== undefined ? { fileName: input.fileName } : {}),
          ...(input.fileType !== undefined ? { fileType: input.fileType } : {}),
          ...(input.fileSizeBytes !== undefined
            ? { fileSizeBytes: BigInt(input.fileSizeBytes) }
            : {}),
          ...(input.storagePath !== undefined
            ? { storagePath: input.storagePath }
            : {}),
        },
        select: {
          id: true,
          fileName: true,
          fileType: true,
          fileSizeBytes: true,
          isSecret: true,
        },
      });

      await tx.actionLog.create({
        data: {
          id: crypto.randomUUID(),
          accountIdRelated: accountId,
          sessionIdRelated: sessionId,
          tableIdRelated: submissionId,
          tableName: "data_submissions",
          action: "update",
          description: `Updated submission "${submissionId}" and reset review status to hold.`,
          createdAt: now,
        },
      });

      return {
        id: submission.id,
        data_requirement_id: submission.dataRequirementId,
        period_id: submission.periodId,
        status: submission.status,
        reviewer_message: submission.reviewerMessage,
        reviewed_at: submission.reviewedAt,
        created_at: submission.createdAt,
        updated_at: submission.updatedAt,
        is_public: submission.isPublic,
        proof_link: submission.proofLink,
        entry: {
          id: entry.id,
          file_name: entry.fileName,
          file_type: entry.fileType,
          file_size_bytes: Number(entry.fileSizeBytes),
          is_secret: entry.isSecret,
        },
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
