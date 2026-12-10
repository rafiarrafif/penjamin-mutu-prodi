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
        status: true,
        reviewerMessage: true,
        reviewedAt: true,
        createdAt: true,
        updatedAt: true,
        isPublic: true,
        proofLink: true,
        dataEntry: {
          select: {
            id: true,
            fileName: true,
            fileType: true,
            fileSizeBytes: true,
            isSecret: true,
          },
        },
      },
    });
    if (!submission) return null;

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
      entry: submission.dataEntry
        ? {
            id: submission.dataEntry.id,
            file_name: submission.dataEntry.fileName,
            file_type: submission.dataEntry.fileType,
            file_size_bytes: Number(submission.dataEntry.fileSizeBytes),
            is_secret: submission.dataEntry.isSecret,
          }
        : null,
    };
  }
}
