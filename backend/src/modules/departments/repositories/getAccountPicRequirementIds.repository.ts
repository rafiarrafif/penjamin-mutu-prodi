import { prisma } from "../../../utils/prisma";

export abstract class GetAccountPicRequirementIdsRepository {
  static async findAll(accountId: string): Promise<string[]> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const activeAccount = await prisma.account.findFirst({
      where: { id: accountId, deletedAt: null },
      select: { id: true },
    });
    if (!activeAccount) return [];

    const memberships = await prisma.departmentMember.findMany({
      where: {
        accountId,
        startDate: { lte: today },
        OR: [{ endDate: null }, { endDate: { gte: today } }],
      },
      select: { departmentId: true },
      distinct: ["departmentId"],
    });

    const membershipDepartmentIds = [
      ...new Set(memberships.map(({ departmentId }) => departmentId)),
    ];
    if (membershipDepartmentIds.length === 0) return [];

    const activeDepartments = await prisma.department.findMany({
      where: {
        id: { in: membershipDepartmentIds },
        deletedAt: null,
      },
      select: { id: true },
    });

    const activeDepartmentIds = activeDepartments.map(({ id }) => id);
    if (activeDepartmentIds.length === 0) return [];

    const assignments = await prisma.departmentPic.findMany({
      where: {
        departmentId: { in: activeDepartmentIds },
        startDate: { lte: today },
        OR: [{ endDate: null }, { endDate: { gte: today } }],
      },
      select: { dataRequirementId: true },
    });

    const assignedRequirementIds = [
      ...new Set(assignments.map(({ dataRequirementId }) => dataRequirementId)),
    ];
    if (assignedRequirementIds.length === 0) return [];

    const activeRequirements = await prisma.dataRequirement.findMany({
      where: {
        id: { in: assignedRequirementIds },
        deletedAt: null,
      },
      select: { id: true },
    });

    return activeRequirements.map(({ id }) => id);
  }
}
