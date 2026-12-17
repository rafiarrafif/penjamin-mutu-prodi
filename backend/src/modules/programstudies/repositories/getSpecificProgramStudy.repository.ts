import { prisma } from "../../../utils/prisma";

export abstract class GetSpecificProgramStudyRepository {
  static findById(programStudyId: string) {
    return prisma.programStudy.findFirst({
      where: { id: programStudyId, deletedAt: null },
      select: {
        id: true,
        name: true,
        slug: true,
        sortname: true,
        level: true,
        createdAt: true,
        updatedAt: true,
        deletedAt: true,
        submissions: {
          where: { deletedAt: null },
          orderBy: [{ createdAt: "desc" }, { id: "desc" }],
          select: {
            id: true,
            dataRequirementId: true,
            periodId: true,
            status: true,
            isPublic: true,
            proofLink: true,
            reviewerMessage: true,
            reviewedAt: true,
            createdAt: true,
            updatedAt: true,
          },
        },
      },
    });
  }
}
