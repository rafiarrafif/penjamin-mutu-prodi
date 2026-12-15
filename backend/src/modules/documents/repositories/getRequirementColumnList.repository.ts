import { prisma } from "../../../utils/prisma";

export abstract class GetRequirementColumnListRepository {
  static findRequirement(data_requirement_id: string) {
    return prisma.dataRequirement.findFirst({
      where: { id: data_requirement_id, deletedAt: null },
      select: { id: true },
    });
  }
}
