import { prisma } from "../../../utils/prisma";
import type { ListLecturersInput } from "../schemas/listLecturers.schema";
export abstract class ListLecturersRepository {
  static findAll(input: ListLecturersInput) {
    return prisma.lecturer.findMany({
      where: {
        deletedAt: null,
        ...(input.program_study_id
          ? { programStudyId: input.program_study_id }
          : {}),
        ...(input.period_id ? { periodId: input.period_id } : {}),
        ...(input.employment_status
          ? { employmentStatus: input.employment_status }
          : {}),
        ...(input.highest_degree
          ? { highestDegree: input.highest_degree }
          : {}),
        ...(input.functional_position
          ? { functionalPosition: input.functional_position }
          : {}),
      },
      orderBy: { fullName: "asc" },
    });
  }
}
