import type { prisma } from "../../../utils/prisma";

export class GetAllRequirementsRepository {
  constructor(private readonly db: typeof prisma) {}
  findAll(categoryId?: string, frequencyCode?: string) {
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    return this.db.dataRequirement.findMany({
      where: {
        deletedAt: null,
        ...(categoryId ? { dataCategoryId: categoryId } : {}),
        ...(frequencyCode ? { frequencyCode } : {}),
      },
      include: {
        frequency: true,
        departmentPics: {
          where: {
            startDate: { lte: today },
            OR: [{ endDate: null }, { endDate: { gte: today } }],
            department: { deletedAt: null },
          },
          include: { department: { select: { id: true, name: true } } },
        },
      },
      orderBy: { name: "asc" },
    });
  }
}
