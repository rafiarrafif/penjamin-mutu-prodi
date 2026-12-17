import { prisma } from "../../../utils/prisma";

export abstract class GetSpecificRequirementRepository {
  static findByCode(requirementCode: string) {
    return prisma.miniworldRequirement.findUnique({
      where: { code: requirementCode },
      include: { category: true },
    });
  }
}
