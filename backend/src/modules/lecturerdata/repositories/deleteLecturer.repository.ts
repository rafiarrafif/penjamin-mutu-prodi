import { prisma } from "../../../utils/prisma";
export abstract class DeleteLecturerRepository {
  static softDelete(id: string) {
    return prisma.lecturer.update({
      where: { id },
      data: { deletedAt: new Date(), updatedAt: new Date() },
    });
  }
}
