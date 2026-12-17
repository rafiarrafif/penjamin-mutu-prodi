import { prisma } from "../../../utils/prisma";
import type { GetAllRequirementsInput } from "../schemas/getAllRequirements.schema";

export abstract class GetAllRequirementsRepository {
  static findAll(input: GetAllRequirementsInput) {
    return prisma.miniworldRequirement.findMany({
      where: {
        ...(input.category_code ? { categoryCode: input.category_code } : {}),
        ...(input.is_active === undefined ? {} : { isActive: input.is_active }),
      },
      orderBy: [{ categoryCode: "asc" }, { code: "asc" }],
      include: { category: true },
    });
  }
}
