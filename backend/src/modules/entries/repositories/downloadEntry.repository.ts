import { prisma } from "../../../utils/prisma";

export abstract class DownloadEntryRepository {
  static findById(entryId: string) {
    return prisma.dataEntry.findFirst({
      where: {
        id: entryId,
        deletedAt: null,
        submission: { is: { deletedAt: null } },
      },
      select: {
        id: true,
        fileName: true,
        fileType: true,
        storagePath: true,
        isSecret: true,
        submission: {
          select: { dataRequirementId: true },
        },
      },
    });
  }
}
