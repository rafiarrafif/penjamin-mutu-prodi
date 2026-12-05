import type { prisma } from "../../../utils/prisma";

export class DeleteFrequencyRepository {
  constructor(private readonly db: typeof prisma) {}

  findDeletable(code: string) {
    return this.db.frequency.findUnique({ where: { code } });
  }

  countReferences(code: string) {
    return Promise.all([
      this.db.dataRequirement.count({
        where: { frequencyCode: code, deletedAt: null },
      }),
      this.db.period.count({
        where: { frequencyCode: code },
      }),
    ]);
  }

  delete(code: string) {
    return this.db.frequency.delete({ where: { code } });
  }
}
