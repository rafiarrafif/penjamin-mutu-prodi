import type { prisma } from "../../../utils/prisma";

export interface UnassignDepartmentMemberRepositoryPort {
  findActive(
    departmentId: string,
    accountId: string,
  ): Promise<{ id: string; startDate: Date } | null>;
  end(id: string, endDate: Date): Promise<unknown>;
}

export class UnassignDepartmentMemberRepository implements UnassignDepartmentMemberRepositoryPort {
  constructor(private readonly db: typeof prisma) {}

  findActive(departmentId: string, accountId: string) {
    return this.db.departmentHistory.findFirst({
      where: {
        departmentId,
        accountId,
        department: { deletedAt: null },
        account: { deletedAt: null },
        endDate: null,
      },
      select: { id: true, startDate: true },
      orderBy: { startDate: "desc" },
    });
  }

  end(id: string, endDate: Date) {
    return this.db.departmentHistory.update({
      where: { id },
      data: { endDate },
    });
  }
}
