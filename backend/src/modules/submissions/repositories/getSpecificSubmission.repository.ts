import { prisma } from "../../../utils/prisma";

export abstract class GetSpecificSubmissionRepository {
  static async findById(submissionId: string) {
    const submission = await prisma.dataSubmission.findFirst({
      where: {
        id: submissionId,
        deletedAt: null,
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
    if (!submission) return null;

    return {
      id: submission.id,
      data_requirement_id: submission.dataRequirementId,
      period_id: submission.periodId,
      account_id_submitter: submission.accountIdSubmitter,
      account_id_reviewer: submission.accountIdReviewer,
      status: submission.status,
      reviewer_message: submission.reviewerMessage,
      reviewed_at: submission.reviewedAt,
      created_at: submission.createdAt,
      updated_at: submission.updatedAt,
      entry: submission.dataEntry
        ? {
            id: submission.dataEntry.id,
            file_name: submission.dataEntry.fileName,
            file_type: submission.dataEntry.fileType,
            file_size_bytes: Number(submission.dataEntry.fileSizeBytes),
            is_secret: submission.dataEntry.isSecret,
            created_at: submission.dataEntry.createdAt,
            updated_at: submission.dataEntry.updatedAt,
          }
        : null,
    };
  }
}
