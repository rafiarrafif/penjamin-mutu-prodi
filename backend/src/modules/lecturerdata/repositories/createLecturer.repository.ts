import { randomUUID } from "crypto";
import { prisma } from "../../../utils/prisma";
import type { CreateLecturerInput } from "../schemas/createLecturer.schema";
export abstract class CreateLecturerRepository {
  static create(input: CreateLecturerInput) {
    const now = new Date();
    return prisma.lecturer.create({
      data: {
        id: randomUUID(),
        nidn: input.nidn ?? null,
        nip: input.nip ?? null,
        fullName: input.full_name,
        employmentStatus: input.employment_status,
        highestDegree: input.highest_degree ?? null,
        functionalPosition: input.functional_position ?? null,
        academicField: input.academic_field ?? null,
        programStudyId: input.program_study_id,
        periodId: input.period_id,
        sourceSubmissionId: input.source_submission_id,
        createdAt: now,
        updatedAt: now,
      },
    });
  }
}
