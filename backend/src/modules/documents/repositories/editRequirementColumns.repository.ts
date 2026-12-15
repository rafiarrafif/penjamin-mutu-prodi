import { prisma } from "../../../utils/prisma";
import type { TemplateColumn } from "../../../helper/parseTemplateCsv";

export abstract class EditRequirementColumnsRepository {
  static findRequirement(id: string) {
    return prisma.dataRequirement.findFirst({
      where: { id, deletedAt: null },
      select: { id: true },
    });
  }
  static count(id: string) {
    return prisma.dataRequirementColumn.count({
      where: { dataRequirementId: id },
    });
  }
  static async replace(
    id: string,
    columns: TemplateColumn[],
    accountId: string,
    sessionId: string,
  ) {
    return prisma.$transaction(async (tx) => {
      await tx.dataRequirementColumn.deleteMany({
        where: { dataRequirementId: id },
      });
      await tx.dataRequirementColumn.createMany({
        data: columns.map((column) => ({
          dataRequirementId: id,
          columnNo: column.column_no,
          columnName: column.column_name,
          columnType: column.column_type,
          description: null,
        })),
      });
      await tx.actionLog.create({
        data: {
          id: crypto.randomUUID(),
          accountIdRelated: accountId,
          sessionIdRelated: sessionId,
          tableIdRelated: id,
          tableName: "data_requirement_columns",
          action: "update",
          description: `Replaced template with ${columns.length} columns.`,
          createdAt: new Date(),
        },
      });
      return columns;
    });
  }
}
