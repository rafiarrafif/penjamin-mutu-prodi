import { randomUUID } from "crypto";
import { prisma } from "../../../utils/prisma";
export abstract class SubmissionRepository {
  static async create(
    input: {
      program_study_id: string;
      period_id: string;
      category_code: string;
      requirement_code: string;
      submission_type: string;
      proof_link?: string;
      is_public?: boolean;
    },
    accountId: string,
  ) {
    const now = new Date();
    return prisma.miniworldSubmission.create({
      data: {
        id: randomUUID(),
        programStudyId: input.program_study_id,
        periodId: input.period_id,
        categoryCode: input.category_code,
        requirementCode: input.requirement_code,
        submissionType: input.submission_type,
        status: "hold",
        version: 1,
        createdById: accountId,
        isPublic: input.is_public ?? false,
        proofLink: input.proof_link ?? null,
        createdAt: now,
        updatedAt: now,
      },
    });
  }
  static list(input: Record<string, unknown>) {
    return prisma.miniworldSubmission.findMany({
      where: {
        deletedAt: null,
        ...(typeof input.program_study_id === "string"
          ? { programStudyId: input.program_study_id }
          : {}),
        ...(typeof input.period_id === "string"
          ? { periodId: input.period_id }
          : {}),
        ...(typeof input.category_code === "string"
          ? { categoryCode: input.category_code }
          : {}),
        ...(typeof input.requirement_code === "string"
          ? { requirementCode: input.requirement_code }
          : {}),
        ...(typeof input.status === "string" ? { status: input.status } : {}),
      },
      include: {
        category: true,
        requirement: true,
        entry: true,
        statusHistories: { orderBy: { createdAt: "desc" } },
      },
      orderBy: { createdAt: "desc" },
    });
  }
}
