import { prisma } from "../../../utils/prisma";
import type { ReviewSubmissionInput } from "../schemas/reviewSubmission.schema";

function createError(message: string, statusCode: number): Error {
  return Object.assign(new Error(message), { statusCode });
}

export abstract class ReviewSubmissionRepository {
  static async review(
    input: ReviewSubmissionInput,
    reviewerId: string,
    sessionId: string,
  ) {
    return prisma.$transaction(async (tx) => {
      const current = await tx.dataSubmission.findFirst({
        where: { id: input.submission_id, deletedAt: null },
        select: {
          id: true,
          dataRequirementId: true,
          periodId: true,
          status: true,
        },
      });
      if (!current) throw createError("Submission not found.", 404);
      if (current.status !== "hold")
        throw createError("Only hold submissions can be reviewed.", 409);

      const latest = await tx.dataSubmission.findFirst({
        where: {
          dataRequirementId: current.dataRequirementId,
          periodId: current.periodId,
          deletedAt: null,
        },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        select: { id: true },
      });
      if (latest?.id !== current.id)
        throw createError(
          "Only the latest active submission can be reviewed.",
          409,
        );

      const now = new Date();
      const updated = await tx.dataSubmission.update({
        where: { id: current.id },
        data: {
          status: input.status,
          reviewerMessage: input.reviewer_message ?? null,
          reviewedAt: now,
          accountIdReviewer: reviewerId,
          updatedAt: now,
        },
        select: {
          id: true,
          dataRequirementId: true,
          periodId: true,
          accountIdSubmitter: true,
          accountIdReviewer: true,
          status: true,
          reviewerMessage: true,
          reviewedAt: true,
          createdAt: true,
          updatedAt: true,
          dataEntry: {
            select: {
              id: true,
              fileName: true,
              fileType: true,
              fileSizeBytes: true,
              isSecret: true,
              createdAt: true,
              updatedAt: true,
            },
          },
        },
      });

      await tx.actionLog.create({
        data: {
          id: crypto.randomUUID(),
          accountIdRelated: reviewerId,
          sessionIdRelated: sessionId,
          tableIdRelated: current.id,
          tableName: "data_submissions",
          action: "update",
          description: `Reviewed submission "${current.id}" with status "${input.status}".`,
          createdAt: now,
        },
      });

      return {
        id: updated.id,
        data_requirement_id: updated.dataRequirementId,
        period_id: updated.periodId,
        account_id_submitter: updated.accountIdSubmitter,
        account_id_reviewer: updated.accountIdReviewer,
        status: updated.status,
        reviewer_message: updated.reviewerMessage,
        reviewed_at: updated.reviewedAt,
        created_at: updated.createdAt,
        updated_at: updated.updatedAt,
        entry: updated.dataEntry
          ? {
              id: updated.dataEntry.id,
              file_name: updated.dataEntry.fileName,
              file_type: updated.dataEntry.fileType,
              file_size_bytes: Number(updated.dataEntry.fileSizeBytes),
              is_secret: updated.dataEntry.isSecret,
              created_at: updated.dataEntry.createdAt,
              updated_at: updated.dataEntry.updatedAt,
            }
          : null,
      };
    });
  }
}
