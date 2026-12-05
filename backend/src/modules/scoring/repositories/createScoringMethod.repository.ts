import { prisma } from "../../../utils/prisma";
export abstract class CreateScoringMethodRepository {
  static findRequirement(id: string) {
    return prisma.dataRequirement.findFirst({
      where: { id, deletedAt: null },
      select: { id: true, name: true },
    });
  }
  static async create(
    input: {
      dataRequirementObjectiveId: string;
      name: string;
      formula: string;
      successRate: number | null;
      description: string | null;
    },
    accountId: string,
    sessionId: string,
    variables: string[],
  ) {
    const now = new Date();
    return prisma.$transaction(async (tx) => {
      const method = await tx.scoringMethod.create({
        data: {
          id: crypto.randomUUID(),
          dataRequirementObjectiveId: input.dataRequirementObjectiveId,
          name: input.name,
          formula: input.formula,
          successRate: input.successRate,
          description: input.description,
          createdAt: now,
          updatedAt: now,
        },
      });
      await tx.actionLog.create({
        data: {
          id: crypto.randomUUID(),
          accountIdRelated: accountId,
          sessionIdRelated: sessionId,
          tableIdRelated: method.id,
          tableName: "scoring_methods",
          action: "create",
          description: `Created scoring method "${method.name}" with variables ${variables.join(", ")}.`,
          createdAt: now,
        },
      });
      return method;
    });
  }
}
