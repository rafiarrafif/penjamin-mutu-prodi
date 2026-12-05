import type { prisma } from "../../../utils/prisma";

export interface GetAllDepartmentsRepositoryPort {
  findAll(accountId: string, accountRole: string): Promise<unknown[]>;
}

export class GetAllDepartmentsRepository implements GetAllDepartmentsRepositoryPort {
  constructor(private readonly db: typeof prisma) {}

  async findAll(accountId: string, accountRole: string) {
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    const role = accountRole.toLowerCase();
    const isLecturer = role === "lecturer";

    const activeHistoryWhere = {
      startDate: { lte: today },
      OR: [{ endDate: null }, { endDate: { gte: today } }],
    };

    const [departments, activeMembers, activePics, activeRequirements] =
      await Promise.all([
        this.db.department.findMany({
          where: { deletedAt: null },
          select: {
            id: true,
            name: true,
            description: true,
          },
          orderBy: { name: "asc" },
        }),
        this.db.departmentMember.findMany({
          where: {
            ...activeHistoryWhere,
            ...(isLecturer ? { accountId } : {}),
          },
          select: { departmentId: true },
        }),
        this.db.departmentPic.findMany({
          where: {
            startDate: { lte: today },
            OR: [{ endDate: null }, { endDate: { gte: today } }],
            department: { deletedAt: null },
            requirement: { deletedAt: null },
          },
          select: { departmentId: true, dataRequirementId: true },
        }),
        this.db.dataRequirement.findMany({
          where: { deletedAt: null },
          select: { id: true },
        }),
      ]);

    const activeDepartmentIds = new Set(
      activeMembers
        .map((member: { departmentId: string }) => member.departmentId)
        .filter(
          (departmentId: string, index: number, ids: string[]) =>
            ids.indexOf(departmentId) === index,
        ),
    );

    const memberCounts = new Map<string, number>();
    for (const member of activeMembers) {
      memberCounts.set(
        member.departmentId,
        (memberCounts.get(member.departmentId) ?? 0) + 1,
      );
    }

    const activeRequirementIds = new Set(
      activeRequirements.map((requirement: { id: string }) => requirement.id),
    );
    const picCounts = new Map<string, number>();
    for (const pic of activePics) {
      if (!activeRequirementIds.has(pic.dataRequirementId)) continue;
      picCounts.set(
        pic.departmentId,
        (picCounts.get(pic.departmentId) ?? 0) + 1,
      );
    }

    const visibleDepartments = isLecturer
      ? departments.filter((department: { id: string }) =>
          activeDepartmentIds.has(department.id),
        )
      : departments;

    return visibleDepartments.map(
      (department: {
        id: string;
        name: string;
        description: string | null;
      }) => ({
        id: department.id,
        name: department.name,
        description: department.description,
        active_member_count: memberCounts.get(department.id) ?? 0,
        active_pic_assignment_count: picCounts.get(department.id) ?? 0,
      }),
    );
  }
}
