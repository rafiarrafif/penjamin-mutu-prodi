import { prisma } from "../../../utils/prisma";

export abstract class EditProgramStudyRepository {
  static findEditable(programStudyId: string) {
    return prisma.programStudy.findFirst({
      where: { id: programStudyId, deletedAt: null },
      select: { id: true, name: true },
    });
  }

  static findSlugExceptId(slug: string, programStudyId: string) {
    return prisma.programStudy.findFirst({
      where: { slug, id: { not: programStudyId } },
      select: { id: true },
    });
  }

  static updateById(
    programStudyId: string,
    data: {
      name?: string;
      slug?: string;
      sortname?: string | null;
      level?: string;
    },
  ) {
    return prisma.programStudy.update({
      where: { id: programStudyId },
      data: { ...data, updatedAt: new Date() },
    });
  }
}
