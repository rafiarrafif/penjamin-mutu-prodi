import { prisma } from "../../../utils/prisma";
import type { GetDeletedProgramStudiesInput } from "../schemas/getDeletedProgramStudies.schema";

export abstract class GetDeletedProgramStudiesRepository {
  static findDeleted(input: GetDeletedProgramStudiesInput) {
    return prisma.programStudy.findMany({
      where: {
        deletedAt: { not: null },
        ...(input.name ? { name: { contains: input.name } } : {}),
        ...(input.slug ? { slug: { contains: input.slug } } : {}),
        ...(input.sortname ? { sortname: { contains: input.sortname } } : {}),
      },
      orderBy: [{ deletedAt: "desc" }, { id: "asc" }],
      skip: (input.page - 1) * input.limit,
      take: input.limit,
    });
  }
}
