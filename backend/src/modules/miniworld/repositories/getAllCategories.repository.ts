import { prisma } from "../../../utils/prisma";

export abstract class GetAllCategoriesRepository {
  static findAll() {
    return prisma.miniworldCategory.findMany({
      orderBy: { sortOrder: "asc" },
      include: {
        requirements: { where: { isActive: true }, orderBy: { code: "asc" } },
      },
    });
  }
}
