import type { prisma } from "../../../utils/prisma";

export class EditPeriodRepository {
  constructor(private readonly db: typeof prisma) {}

  findEditable(id: string) {
    return this.db.period.findUnique({
      where: { id },
      include: { frequency: true },
    });
  }

  findFrequency(code: string) {
    return this.db.frequency.findFirst({
      where: { code },
      select: { code: true },
    });
  }

  countSubmissions(id: string) {
    return this.db.dataSubmission.count({
      where: { periodId: id, deletedAt: null },
    });
  }

  update(id: string, data: Record<string, unknown>) {
    return this.db.period.update({
      where: { id },
      data,
      include: { frequency: true },
    });
  }
}
