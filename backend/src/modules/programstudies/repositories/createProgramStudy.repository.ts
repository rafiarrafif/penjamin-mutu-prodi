import { prisma } from "../../../utils/prisma";
import type { CreateProgramStudyInput } from "../schemas/createProgramStudy.schema";

export abstract class CreateProgramStudyRepository {
  static findSlug(slug: string) {
    return prisma.programStudy.findFirst({
      where: { slug },
      select: { id: true },
    });
  }

  static create(input: CreateProgramStudyInput) {
    const now = new Date();
    return prisma.programStudy.create({
      data: {
        id: crypto.randomUUID(),
        name: input.name,
        slug: input.slug,
        sortname: input.sortname ?? null,
        level: input.level,
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
      },
    });
  }
}
