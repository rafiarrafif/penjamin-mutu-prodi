import type { prisma } from "../../../utils/prisma";

export interface UnassignDepartmentPicRepositoryPort {
  findActive(
    departmentId: string,
    requirementId: string,
  ): Promise<{ id: string; startDate: Date } | null>;
  end(id: string, endDate: Date): Promise<unknown>;
}

export class UnassignDepartmentPicRepository implements UnassignDepartmentPicRepositoryPort {
  constructor(private readonly db: typeof prisma) {}

  findActive(departmentId: string, requirementId: string) {
    return this.db.departmentPic.findFirst({
      where: {
        departmentId,
        dataRequirementId: requirementId,
        endDate: null,
        department: { deletedAt: null },
        requirement: { deletedAt: null },
      },
      select: { id: true, startDate: true },
      orderBy: { startDate: "desc" },
    });
  }

  end(id: string, endDate: Date) {
    return this.db.departmentPic.update({
      where: { id },
      data: { endDate, updatedAt: new Date() },
    });
  }
}
