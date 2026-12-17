import type { GetSpecificProgramStudyInput } from "../schemas/getSpecificProgramStudy.schema";
import { GetSpecificProgramStudyRepository } from "../repositories/getSpecificProgramStudy.repository";

export abstract class GetSpecificProgramStudyService {
  static async execute(input: GetSpecificProgramStudyInput) {
    const programStudy = await GetSpecificProgramStudyRepository.findById(
      input.program_study_id,
    );
    if (!programStudy)
      throw Object.assign(new Error("Program study not found."), {
        statusCode: 404,
      });

    return {
      id: programStudy.id,
      name: programStudy.name,
      slug: programStudy.slug,
      sortname: programStudy.sortname,
      level: programStudy.level,
      created_at: programStudy.createdAt,
      updated_at: programStudy.updatedAt,
      deleted_at: programStudy.deletedAt,
      submissions: programStudy.submissions.map((submission) => ({
        id: submission.id,
        data_requirement_id: submission.dataRequirementId,
        period_id: submission.periodId,
        status: submission.status,
        is_public: submission.isPublic,
        proof_link: submission.proofLink,
        reviewer_message: submission.reviewerMessage,
        reviewed_at: submission.reviewedAt,
        created_at: submission.createdAt,
        updated_at: submission.updatedAt,
      })),
    };
  }
}
