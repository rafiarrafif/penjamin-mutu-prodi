import { randomUUID } from "crypto";
import { prisma } from "../../../utils/prisma";
export abstract class StudentDataService {
  static listCohorts(input: Record<string, unknown>) {
    return prisma.cohort.findMany({
      where: {
        deletedAt: null,
        ...(typeof input.program_study_id === "string"
          ? { programStudyId: input.program_study_id }
          : {}),
        ...(typeof input.period_id === "string"
          ? { periodId: input.period_id }
          : {}),
      },
      orderBy: { year: "desc" },
    });
  }
  static listOutcomes(input: Record<string, unknown>) {
    return prisma.studentOutcome.findMany({
      where: {
        deletedAt: null,
        ...(typeof input.program_study_id === "string"
          ? { programStudyId: input.program_study_id }
          : {}),
        ...(typeof input.period_id === "string"
          ? { periodId: input.period_id }
          : {}),
      },
      orderBy: { cohortYear: "desc" },
    });
  }
  static async createCohort(input: Record<string, unknown>) {
    const now = new Date();
    return prisma.cohort.create({
      data: {
        id: randomUUID(),
        year: Number(input.year),
        acceptedCount: Number(input.accepted_count),
        graduateCount: Number(input.graduate_count),
        timelyGraduateCount: Number(input.timely_graduate_count),
        withdrawnCount: Number(input.withdrawn_count),
        programStudyId: String(input.program_study_id),
        periodId: String(input.period_id),
        sourceSubmissionId: String(input.source_submission_id),
        createdAt: now,
        updatedAt: now,
      },
    });
  }
  static async createOutcome(input: Record<string, unknown>) {
    const now = new Date();
    return prisma.studentOutcome.create({
      data: {
        id: randomUUID(),
        cohortYear: Number(input.cohort_year),
        status: String(input.status),
        waitingDays:
          input.waiting_days === undefined ? null : Number(input.waiting_days),
        suitabilityScore:
          input.suitability_score === undefined
            ? null
            : Number(input.suitability_score),
        programStudyId: String(input.program_study_id),
        periodId: String(input.period_id),
        sourceSubmissionId: String(input.source_submission_id),
        createdAt: now,
        updatedAt: now,
      },
    });
  }
}
