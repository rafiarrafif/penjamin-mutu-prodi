import { prisma } from "../../../utils/prisma";
export abstract class GetScoringMethodListRepository {
  static findAll(id?: string) {
    return prisma.scoringMethod.findMany({
      where: {
        deletedAt: null,
        ...(id ? { dataRequirementObjectiveId: id } : {}),
      },
      include: { objective: { select: { id: true, name: true } } },
      orderBy: { createdAt: "desc" },
    });
  }
}
