import type { z } from "zod";
import { SubmissionRepository } from "../repositories/submission.repository";
export abstract class SubmissionService {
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
    const [category, requirement, programStudy, period] = await Promise.all([
      SubmissionService.category(input.category_code),
      SubmissionService.requirement(input.requirement_code),
      SubmissionService.programStudy(input.program_study_id),
      SubmissionService.period(input.period_id),
    ]);
    if (!category || !requirement || !programStudy || !period)
      throw Object.assign(
        new Error("Submission scope contains missing or deleted fixed data."),
        { statusCode: 404 },
      );
    if (requirement.categoryCode !== input.category_code)
      throw Object.assign(
        new Error("Requirement does not belong to the selected category."),
        { statusCode: 409 },
      );
    if (!requirement.isActive)
      throw Object.assign(
        new Error("The selected requirement is not active."),
        { statusCode: 409 },
      );
    if (requirement.submissionType !== input.submission_type)
      throw Object.assign(
        new Error("Submission type does not match the fixed requirement."),
        { statusCode: 409 },
      );
    return SubmissionRepository.create(input, accountId);
  }
  static async category(code: string) {
    const { prisma } = await import("../../../utils/prisma");
    return prisma.miniworldCategory.findUnique({ where: { code } });
  }
  static async requirement(code: string) {
    const { prisma } = await import("../../../utils/prisma");
    return prisma.miniworldRequirement.findUnique({ where: { code } });
  }
  static async programStudy(id: string) {
    const { prisma } = await import("../../../utils/prisma");
    return prisma.programStudy.findFirst({ where: { id, deletedAt: null } });
  }
  static async period(id: string) {
    const { prisma } = await import("../../../utils/prisma");
    return prisma.period.findUnique({ where: { id } });
  }
  static list(input: Record<string, unknown>) {
    return SubmissionRepository.list(input);
  }
}
