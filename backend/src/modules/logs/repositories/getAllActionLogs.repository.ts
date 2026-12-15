import { prisma } from "../../../utils/prisma";
import type { GetAllActionLogsInput } from "../schemas/getAllActionLogs.schema";

export abstract class GetAllActionLogsRepository {
  static findAll(input: GetAllActionLogsInput) {
    return prisma.actionLog
      .findMany({
        where: {
          ...(input.table_name ? { tableName: input.table_name } : {}),
          ...(input.table_id_related
            ? { tableIdRelated: input.table_id_related }
            : {}),
          ...(input.account_id ? { accountIdRelated: input.account_id } : {}),
        },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        skip: (input.page - 1) * input.limit,
        take: input.limit,
        select: {
          id: true,
          accountIdRelated: true,
          sessionIdRelated: true,
          tableIdRelated: true,
          tableName: true,
          action: true,
          description: true,
          createdAt: true,
          account: {
            select: {
              id: true,
              fullname: true,
              email: true,
              role: true,
            },
          },
        },
      })
      .then((logs) =>
        logs.map((log) => ({
          id: log.id,
          account_id_related: log.accountIdRelated,
          session_id_related: log.sessionIdRelated,
          table_id_related: log.tableIdRelated,
          table_name: log.tableName,
          action: log.action,
          description: log.description,
          created_at: log.createdAt,
          account: {
            id: log.account.id,
            fullname: log.account.fullname,
            email: log.account.email,
            role: log.account.role,
          },
        })),
      );
  }
}
