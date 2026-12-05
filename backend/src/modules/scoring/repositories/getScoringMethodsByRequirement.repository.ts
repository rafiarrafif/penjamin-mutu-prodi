import { prisma } from "../../../utils/prisma";

export abstract class GetScoringMethodsByRequirementRepository {
  static findAll(data_requirement_id: string) {
    return prisma.scoringMethod.findMany({
      where: {
        dataRequirementObjectiveId: data_requirement_id,
        deletedAt: null,
      },
      select: {
        id: true,
        name: true,
        formula: true,
        results: {
          where: { status: "loading" },
          select: { dataSubmissionId: true },
          take: 1,
        },
      },
    });
  }
}
