import { prisma } from "../../../utils/prisma";
export abstract class GetSpecificLecturerRepository {
  static findById(id: string) {
    return prisma.lecturer.findFirst({ where: { id, deletedAt: null } });
  }
}
