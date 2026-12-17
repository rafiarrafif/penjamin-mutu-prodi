import { prisma } from "../../../utils/prisma";
import type { GetAllSubmissionsInput } from "../schemas/getAllSubmissions.schema";

export abstract class GetAllSubmissionsRepository {
  static async findAll(input: GetAllSubmissionsInput) {
    const submissions = await prisma.dataSubmission.findMany({
      where: {
        deletedAt: null,
        ...(input.data_requirement_id
          ? { dataRequirementId: input.data_requirement_id }
          : {}),
        ...(input.period_id ? { periodId: input.period_id } : {}),
      },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      select: {
        id: true,
        dataRequirementId: true,
        periodId: true,
        status: true,
        reviewerMessage: true,
        reviewedAt: true,
        createdAt: true,
        updatedAt: true,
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
        programStudy: {
          select: {
            id: true,
            name: true,
            slug: true,
            sortname: true,
            level: true,
          },
        },
      },
    });

    return submissions.map((submission) => ({
      id: submission.id,
      data_requirement_id: submission.dataRequirementId,
      period_id: submission.periodId,
      status: submission.status,
      reviewer_message: submission.reviewerMessage,
      reviewed_at: submission.reviewedAt,
      created_at: submission.createdAt,
      updated_at: submission.updatedAt,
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
      study: submission.programStudy
        ? {
            id: submission.programStudy.id,
            name: submission.programStudy.name,
            slug: submission.programStudy.slug,
            sortname: submission.programStudy.sortname,
            level: submission.programStudy.level,
          }
        : null,
    }));
  }
}
