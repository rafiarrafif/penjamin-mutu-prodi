import type { prisma } from "../../../utils/prisma";

export interface CreateDepartmentRecord {
  name: string;
  description?: string;
  accountIdCreator: string;
}

export interface CreateNewDepartmentRepositoryPort {
  create(input: CreateDepartmentRecord): Promise<unknown>;
}

export class CreateNewDepartmentRepository implements CreateNewDepartmentRepositoryPort {
  constructor(private readonly db: typeof prisma) {}

  create({ name, description, accountIdCreator }: CreateDepartmentRecord) {
    const now = new Date();
    const code = `DEP-${crypto.randomUUID().replaceAll("-", "").slice(0, 16).toUpperCase()}`;
    return this.db.department.create({
      data: {
        id: crypto.randomUUID(),
        code,
        name,
        description: description ?? null,
        accountIdCreator,
        createdAt: now,
        updatedAt: now,
      },
    });
  }
}
