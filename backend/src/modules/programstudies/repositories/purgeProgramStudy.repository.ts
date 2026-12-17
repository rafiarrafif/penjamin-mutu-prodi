import { prisma } from "../../../utils/prisma";

export abstract class PurgeProgramStudyRepository {
  static findPurgeable(programStudyId: string) {
    return prisma.programStudy.findFirst({
      where: { id: programStudyId, deletedAt: { not: null } },
      select: { id: true, name: true },
    });
  }

  static countSubmissions(programStudyId: string) {
    return prisma.miniworldSubmission.count({
      where: { programStudyId },
    });
  }

  static purge(programStudyId: string) {
    return prisma.programStudy.delete({
      where: { id: programStudyId },
    });
  }
}
