import { prisma } from "../../../utils/prisma";
import type { TemplateColumn } from "../../../helper/parseTemplateCsv";

export abstract class CreateRequirementColumnsRepository {
  static findRequirement(id: string) {
    return prisma.dataRequirement.findFirst({
      where: { id, deletedAt: null },
      select: { id: true, name: true },
    });
  }
  static async create(
    id: string,
    columns: TemplateColumn[],
    accountId: string,
    sessionId: string,
  ) {
    return prisma.$transaction(async (tx) => {
      const count = await tx.dataRequirementColumn.count({
        where: { dataRequirementId: id },
      });
      if (count > 0)
        throw Object.assign(
          new Error(
            "Requirement template columns already exist. Use the edit route to replace them.",
          ),
          { statusCode: 409 },
        );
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
          action: "create",
          description: `Created ${columns.length} requirement template columns.`,
          createdAt: new Date(),
        },
      });
      return columns;
    });
  }
}
