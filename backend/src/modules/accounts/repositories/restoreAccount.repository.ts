import type { prisma } from "../../../utils/prisma";

export interface RestoreAccountRepositoryPort {
  restore(
    accountId: string,
    actorId: string,
    sessionId: string,
  ): Promise<unknown>;
}

export class RestoreAccountRepository implements RestoreAccountRepositoryPort {
  constructor(private readonly db: typeof prisma) {}

  restore(accountId: string, actorId: string, sessionId: string) {
    return this.db.$transaction(async (tx) => {
      const account = await tx.account.findFirst({
        where: { id: accountId, deletedAt: { not: null } },
        select: { id: true },
      });
      if (!account)
        throw Object.assign(new Error("Deleted account not found."), {
          statusCode: 404,
        });

      const now = new Date();
      const restoredAccount = await tx.account.update({
        where: { id: accountId },
        data: { deletedAt: null, updatedAt: now },
      });
      await tx.actionLog.create({
        data: {
          id: crypto.randomUUID(),
          accountIdRelated: actorId,
          sessionIdRelated: sessionId,
          tableIdRelated: accountId,
          tableName: "accounts",
          action: "update",
          description: `Restored account "${accountId}".`,
          createdAt: now,
        },
      });

      return restoredAccount;
    });
  }
}
