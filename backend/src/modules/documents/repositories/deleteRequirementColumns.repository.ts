import { prisma } from "../../../utils/prisma";
export abstract class DeleteRequirementColumnsRepository {
  static findRequirement(id: string) {
    return prisma.dataRequirement.findFirst({
      where: { id, deletedAt: null },
      select: { id: true },
    });
  }
  static count(id: string) {
    return prisma.dataRequirementColumn.count({
      where: { dataRequirementId: id },
    });
  }
  static async remove(id: string, accountId: string, sessionId: string) {
    return prisma.$transaction(async (tx) => {
      const count = await tx.dataRequirementColumn.count({
        where: { dataRequirementId: id },
      });
      await tx.dataRequirementColumn.deleteMany({
        where: { dataRequirementId: id },
      });
      await tx.actionLog.create({
        data: {
          id: crypto.randomUUID(),
          accountIdRelated: accountId,
          sessionIdRelated: sessionId,
          tableIdRelated: id,
          tableName: "data_requirement_columns",
          action: "delete",
          description: `Deleted ${count} requirement template columns.`,
          createdAt: new Date(),
        },
      });
      return count;
    });
  }
}
