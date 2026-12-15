import { prisma } from "../../../utils/prisma";
export abstract class RunScoringJobRepository {
  static findActiveMethodById(id: string) {
    return prisma.scoringMethod.findFirst({
      where: { id, deletedAt: null },
      select: { id: true, formula: true, dataRequirementObjectiveId: true },
    });
  }
  static markFinished(submissionId: string, methodId: string, result: string) {
    return prisma.scoringResult.updateMany({
      where: {
        dataSubmissionId: submissionId,
        scoringMethodId: methodId,
        status: "loading",
      },
      data: { result, status: "finished", updatedAt: new Date() },
    });
  }
  static markFailed(submissionId: string, methodId: string) {
    return prisma.scoringResult.updateMany({
      where: {
        dataSubmissionId: submissionId,
        scoringMethodId: methodId,
        status: "loading",
      },
      data: { result: null, status: "failed", updatedAt: new Date() },
    });
  }
}
