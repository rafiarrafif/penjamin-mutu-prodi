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
        code: input.slug
          .toUpperCase()
          .replace(/[^A-Z0-9]/g, "-")
          .slice(0, 32),
        name: input.name,
        slug: input.slug,
        sortname: input.sortname ?? null,
        level: input.level,
        kind: "PRODI",
        isActive: true,
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
      },
    });
  }
}
