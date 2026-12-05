import type { prisma } from "../../../utils/prisma";

export interface AssignDepartmentPicRepositoryPort {
  departmentExists(departmentId: string): Promise<boolean>;
  requirementExists(requirementId: string): Promise<boolean>;
  findPair(
    departmentId: string,
    requirementId: string,
    startDate: Date,
  ): Promise<{ id: string } | null>;
  assign(
    departmentId: string,
    requirementId: string,
    accountIdAssigner: string,
    startDate: Date,
  ): Promise<unknown>;
}

export class AssignDepartmentPicRepository implements AssignDepartmentPicRepositoryPort {
  constructor(private readonly db: typeof prisma) {}
  async departmentExists(departmentId: string) {
    return (
      (await this.db.department.count({
        where: { id: departmentId, deletedAt: null },
      })) > 0
    );
  }
  async requirementExists(requirementId: string) {
    return (
      (await this.db.dataRequirement.count({
        where: { id: requirementId, deletedAt: null },
      })) > 0
    );
  }
  findPair(departmentId: string, requirementId: string, startDate: Date) {
    return this.db.departmentPic.findFirst({
      where: {
        departmentId,
        dataRequirementId: requirementId,
        OR: [{ endDate: null }, { endDate: { gte: startDate } }],
      },
      select: { id: true },
    });
  }
  async assign(
    departmentId: string,
    requirementId: string,
    accountIdAssigner: string,
    startDate: Date,
  ) {
    const now = new Date();
    return this.db.departmentPic.create({
      data: {
        id: crypto.randomUUID(),
        departmentId,
        dataRequirementId: requirementId,
        accountIdAssigner,
        startDate,
        endDate: null,
        createdAt: now,
        updatedAt: now,
      },
    });
  }
}
