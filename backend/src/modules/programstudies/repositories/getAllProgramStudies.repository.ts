import { prisma } from "../../../utils/prisma";
import type { GetAllProgramStudiesInput } from "../schemas/getAllProgramStudies.schema";

export abstract class GetAllProgramStudiesRepository {
  static findAll(input: GetAllProgramStudiesInput) {
    return prisma.programStudy.findMany({
      where: {
        deletedAt: null,
        ...(input.name ? { name: { contains: input.name } } : {}),
        ...(input.slug ? { slug: { contains: input.slug } } : {}),
        ...(input.sortname ? { sortname: { contains: input.sortname } } : {}),
      },
      orderBy: [{ name: "asc" }, { id: "asc" }],
      skip: (input.page - 1) * input.limit,
      take: input.limit,
      select: {
        id: true,
        name: true,
        slug: true,
        sortname: true,
        level: true,
        createdAt: true,
        updatedAt: true,
        deletedAt: true,
      },
    });
  }
}
