import { prisma } from "../../../utils/prisma";
export abstract class GetScoringMethodDetailRepository {
  static findById(id: string) {
    return prisma.scoringMethod.findFirst({
      where: { id, deletedAt: null },
      include: { objective: { select: { id: true, name: true } } },
    });
  }
}
