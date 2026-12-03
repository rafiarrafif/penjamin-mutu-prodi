import { prisma } from "../../../utils/prisma";

function createError(message: string, statusCode: number): Error {
  return Object.assign(new Error(message), { statusCode });
}

export abstract class SetEntrySecretRepository {
  static async update(
    entryId: string,
    isSecret: boolean,
    accountId: string,
    sessionId: string,
  ) {
    return prisma.$transaction(async (tx) => {
      const current = await tx.dataEntry.findFirst({
        where: {
          id: entryId,
          deletedAt: null,
          submission: { is: { deletedAt: null } },
        },
        select: { id: true, isSecret: true },
      });
      if (!current)
        throw createError("Entry or its submission was not found.", 404);
      if (current.isSecret === isSecret)
        throw createError(
          "The entry already has the requested secret value.",
          409,
        );

      const now = new Date();
      const entry = await tx.dataEntry.update({
        where: { id: entryId },
        data: { isSecret, updatedAt: now },
        select: { id: true, isSecret: true },
      });
      await tx.actionLog.create({
        data: {
          id: crypto.randomUUID(),
          accountIdRelated: accountId,
          sessionIdRelated: sessionId,
          tableIdRelated: entry.id,
          tableName: "data_entries",
          action: "update",
          description: `Set entry "${entry.id}" secret flag to ${entry.isSecret}.`,
          createdAt: now,
        },
      });

      return { entry_id: entry.id, is_secret: entry.isSecret };
    });
  }
}
