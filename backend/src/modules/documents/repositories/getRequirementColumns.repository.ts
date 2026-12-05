import { prisma } from "../../../utils/prisma";

export abstract class GetRequirementColumnsRepository {
  static findAll(data_requirement_id: string) {
    return prisma.dataRequirementColumn.findMany({
      where: { dataRequirementId: data_requirement_id },
      orderBy: { columnNo: "asc" },
      select: {
        columnNo: true,
        columnName: true,
        columnType: true,
        description: true,
      },
    });
  }
}
