import { prisma } from "../../../utils/prisma";
import type { EditLecturerInput } from "../schemas/editLecturer.schema";
export abstract class EditLecturerRepository {
  static update(input: EditLecturerInput) {
    return prisma.lecturer.update({
      where: { id: input.lecturer_id },
      data: {
        ...(input.nidn !== undefined ? { nidn: input.nidn } : {}),
        ...(input.nip !== undefined ? { nip: input.nip } : {}),
        ...(input.full_name !== undefined ? { fullName: input.full_name } : {}),
        ...(input.employment_status !== undefined
          ? { employmentStatus: input.employment_status }
          : {}),
        ...(input.highest_degree !== undefined
          ? { highestDegree: input.highest_degree }
          : {}),
        ...(input.functional_position !== undefined
          ? { functionalPosition: input.functional_position }
          : {}),
        ...(input.academic_field !== undefined
          ? { academicField: input.academic_field }
          : {}),
        updatedAt: new Date(),
      },
    });
  }
}
