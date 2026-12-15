import { prisma } from "../../../utils/prisma";
export abstract class DeleteScoringMethodRepository {
  static findById(id: string) {
    return prisma.scoringMethod.findFirst({
      where: { id, deletedAt: null },
      include: { objective: { select: { id: true, name: true } } },
    });
  }
  static hasLoading(id: string) {
    return prisma.scoringResult.findFirst({
      where: { scoringMethodId: id, status: "loading" },
      select: { scoringMethodId: true },
    });
  }
  static async softDelete(id: string, accountId: string, sessionId: string) {
    const now = new Date();
    return prisma.$transaction(async (tx) => {
      const method = await tx.scoringMethod.update({
        where: { id },
        data: { deletedAt: now, updatedAt: now },
      });
      await tx.actionLog.create({
        data: {
          id: crypto.randomUUID(),
          accountIdRelated: accountId,
          sessionIdRelated: sessionId,
          tableIdRelated: id,
          tableName: "scoring_methods",
          action: "delete",
          description: `Soft deleted scoring method "${method.name}".`,
          createdAt: now,
        },
      });
      return method;
    });
  }
}
