import { prisma } from "../../../utils/prisma";

export abstract class GetSubmissionForScoringRepository {
  static findById(submission_id: string) {
    return prisma.dataSubmission.findFirst({
      where: { id: submission_id, deletedAt: null },
      select: {
        id: true,
        status: true,
        dataRequirementId: true,
        dataEntry: {
          select: {
            id: true,
            fileName: true,
            fileType: true,
            storagePath: true,
            isSecret: true,
          },
        },
      },
    });
  }
}
