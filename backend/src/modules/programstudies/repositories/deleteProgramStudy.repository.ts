import { prisma } from "../../../utils/prisma";

export abstract class DeleteProgramStudyRepository {
  static findDeletable(programStudyId: string) {
    return prisma.programStudy.findFirst({
      where: { id: programStudyId, deletedAt: null },
      select: { id: true, name: true },
    });
  }

  static countSubmissions(programStudyId: string) {
    return prisma.miniworldSubmission.count({
      where: { programStudyId, deletedAt: null },
    });
  }

  static softDelete(programStudyId: string) {
    const now = new Date();
    return prisma.programStudy.update({
      where: { id: programStudyId },
      data: { deletedAt: now, updatedAt: now },
    });
  }
}
