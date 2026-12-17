import { prisma } from "../../../utils/prisma";

export abstract class GetSpecificCategoryRepository {
  static findByCode(categoryCode: string) {
    return prisma.miniworldCategory.findUnique({
      where: { code: categoryCode },
      include: { requirements: { orderBy: { code: "asc" } } },
    });
  }
}
