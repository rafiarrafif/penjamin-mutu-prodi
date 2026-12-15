import { prisma } from "../../../utils/prisma";
export abstract class EditScoringMethodRepository {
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
  static async update(
    id: string,
    data: {
      name?: string;
      formula?: string;
      successRate?: number | null;
      description?: string | null;
    },
    accountId: string,
    sessionId: string,
  ) {
    const now = new Date();
    return prisma.$transaction(async (tx) => {
      const method = await tx.scoringMethod.update({
        where: { id },
        data: { ...data, updatedAt: now },
      });
      await tx.actionLog.create({
        data: {
          id: crypto.randomUUID(),
          accountIdRelated: accountId,
          sessionIdRelated: sessionId,
          tableIdRelated: id,
          tableName: "scoring_methods",
          action: "update",
          description: `Updated scoring method "${method.name}".`,
          createdAt: now,
        },
      });
      return method;
    });
  }
}
