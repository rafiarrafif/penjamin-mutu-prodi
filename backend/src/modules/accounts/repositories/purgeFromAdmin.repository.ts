import type { prisma } from "../../../utils/prisma";

function createError(message: string, statusCode: number): Error {
  return Object.assign(new Error(message), { statusCode });
}

export interface PurgeFromAdminRepositoryPort {
  purge(
    accountId: string,
    actorId: string,
    sessionId: string,
  ): Promise<{ id: string }>;
}

export class PurgeFromAdminRepository implements PurgeFromAdminRepositoryPort {
  constructor(private readonly db: typeof prisma) {}

  async purge(accountId: string, actorId: string, sessionId: string) {
    return this.db.$transaction(async (tx) => {
      const account = await tx.account.findFirst({
        where: { id: accountId, deletedAt: { not: null } },
        select: { id: true },
      });
      if (!account)
        throw createError("Only deleted accounts can be purged.", 404);

      const createdDepartmentCount = await tx.department.count({
        where: { accountIdCreator: accountId },
      });
      if (createdDepartmentCount > 0)
        throw createError(
          "This account created departments. Reassign or remove those departments before purging the account.",
          409,
        );

      const sessions = await tx.session.findMany({
        where: { accountId },
        select: { id: true },
      });
      const sessionIds = sessions.map((session) => session.id);

      await tx.actionLog.deleteMany({
        where: {
          OR: [
            { accountIdRelated: accountId },
            ...(sessionIds.length > 0
              ? [{ sessionIdRelated: { in: sessionIds } }]
              : []),
          ],
        },
      });
      await tx.accountNotification.deleteMany({ where: { accountId } });
      await tx.departmentMember.deleteMany({
        where: {
          OR: [{ accountId }, { accountIdAssigner: accountId }],
        },
      });
      await tx.departmentPic.deleteMany({
        where: { accountIdAssigner: accountId },
      });
      await tx.session.deleteMany({ where: { accountId } });

      await tx.actionLog.create({
        data: {
          id: crypto.randomUUID(),
          accountIdRelated: actorId,
          sessionIdRelated: sessionId,
          tableIdRelated: accountId,
          tableName: "accounts",
          action: "delete",
          description: `Permanently purged deleted account "${accountId}".`,
          createdAt: new Date(),
        },
      });

      await tx.account.delete({ where: { id: accountId } });
      return { id: accountId };
    });
  }
}
