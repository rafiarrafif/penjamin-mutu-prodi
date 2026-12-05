import { GetSubmissionForScoringRepository } from "../repositories/getSubmissionForScoring.repository";

export abstract class GetSubmissionForScoringService {
  static async execute({ submission_id }: { submission_id: string }) {
    const submission =
      await GetSubmissionForScoringRepository.findById(submission_id);
    if (!submission) return null;
    return {
      id: submission.id,
      status: submission.status,
      data_requirement_id: submission.dataRequirementId,
      entry: submission.dataEntry
        ? {
            id: submission.dataEntry.id,
            file_name: submission.dataEntry.fileName,
            file_type: submission.dataEntry.fileType,
            storage_path: submission.dataEntry.storagePath,
            is_secret: submission.dataEntry.isSecret,
          }
        : null,
    };
  }
}
