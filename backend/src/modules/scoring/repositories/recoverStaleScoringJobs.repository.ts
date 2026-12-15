import { prisma } from "../../../utils/prisma";
export abstract class RecoverStaleScoringJobsRepository {
  static recover() {
    const now = new Date();
    return prisma.scoringResult.updateMany({
      where: { status: "loading" },
      data: { status: "failed", result: null, updatedAt: now },
    });
  }
}
