import { prisma } from "../../../utils/prisma";

export abstract class GetAccountPicRequirementIdsRepository {
  static async findAll(accountId: string): Promise<string[]> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const assignments = await prisma.departmentPic.findMany({
      where: {
        startDate: { lte: today },
        OR: [{ endDate: null }, { endDate: { gte: today } }],
        requirement: { deletedAt: null },
        department: {
          deletedAt: null,
          histories: {
            some: {
              accountId,
              startDate: { lte: today },
              OR: [{ endDate: null }, { endDate: { gte: today } }],
              account: { deletedAt: null },
            },
          },
        },
      },
      select: { dataRequirementId: true },
    });

    return [
      ...new Set(assignments.map(({ dataRequirementId }) => dataRequirementId)),
    ];
  }
}
