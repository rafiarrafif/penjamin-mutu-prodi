import { GetAccountPicRequirementIdsService } from "../../departments/services/getAccountPicRequirementIds.service";
import { GetSpecificSubmissionRepository } from "../repositories/getSpecificSubmission.repository";

const PRIVILEGED_SECRET_ROLES = new Set([
  "admin",
  "director",
  "verifier",
  "verificator",
]);

export abstract class GetSpecificSubmissionService {
  static async execute(submissionId: string, accountId: string, role: string) {
    const submission =
      await GetSpecificSubmissionRepository.findById(submissionId);
    if (!submission)
      throw Object.assign(new Error("Submission not found."), {
        statusCode: 404,
      });

    if (
      submission.entry?.is_secret &&
      !PRIVILEGED_SECRET_ROLES.has(role.toLowerCase())
    ) {
      const picRequirementIds =
        await GetAccountPicRequirementIdsService.execute({
          account_id: accountId,
        });
      if (!picRequirementIds.includes(submission.data_requirement_id))
        throw Object.assign(
          new Error("You cannot view this secret submission."),
          {
            statusCode: 403,
          },
        );
    }
    return submission;
  }
}
