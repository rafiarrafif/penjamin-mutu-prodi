import { prisma } from "../../../utils/prisma";

export abstract class DownloadRequirementColumnsRepository {
  static findActiveRequirement(dataRequirementId: string) {
    return prisma.dataRequirement.findFirst({
      where: { id: dataRequirementId, deletedAt: null },
      select: { name: true },
    });
  }

  static findColumns(dataRequirementId: string) {
    return prisma.dataRequirementColumn.findMany({
      where: { dataRequirementId },
      orderBy: { columnNo: "asc" },
      select: { columnName: true },
    });
  }
}
