import type { prisma } from "../../../utils/prisma";

export interface GetAllDepartmentsRepositoryPort {
  findAll(): Promise<unknown[]>;
}

export class GetAllDepartmentsRepository implements GetAllDepartmentsRepositoryPort {
  constructor(private readonly db: typeof prisma) {}

  async findAll() {
    const departments = await this.db.department.findMany({
      where: { deletedAt: null },
      select: { id: true, name: true, description: true },
      orderBy: { name: "asc" },
    });

    return departments;
  }
}
