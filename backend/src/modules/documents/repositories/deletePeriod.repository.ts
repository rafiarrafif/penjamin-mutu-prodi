import type { prisma } from "../../../utils/prisma";

export class DeletePeriodRepository {
  constructor(private readonly db: typeof prisma) {}

  findDeletable(id: string) {
    return this.db.period.findUnique({ where: { id } });
  }

  countSubmissions(id: string) {
    return this.db.dataSubmission.count({
      where: { periodId: id, deletedAt: null },
    });
  }

  delete(id: string) {
    return this.db.period.delete({ where: { id } });
  }
}
