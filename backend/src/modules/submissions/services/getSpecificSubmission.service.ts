import { canViewSecretEntry } from "../../../helper/canViewSecretEntry";
import { GetAccountPicRequirementIdsService } from "../../departments/services/getAccountPicRequirementIds.service";
import { GetSpecificSubmissionRepository } from "../repositories/getSpecificSubmission.repository";

function createError(message: string, statusCode: number): Error {
  return Object.assign(new Error(message), { statusCode });
}

export abstract class GetSpecificSubmissionService {
  static async execute(
    submissionId: string,
    accountId: string | null,
    role: string | null,
  ) {
    const submission =
      await GetSpecificSubmissionRepository.findById(submissionId);
    if (!submission) throw createError("Submission not found.", 404);

    if (submission.is_public === true) return submission;

    if (!accountId || !role)
      throw createError("Authentication is required.", 401);

    const normalizedRole = role.toLowerCase();
    if (
      !["lecturer", "verifier", "verificator", "admin", "director"].includes(
        normalizedRole,
      )
    )
      throw createError("You cannot access submissions.", 403);

    if (submission.entry?.is_secret) {
      const picRequirementIds = [
        "admin",
        "director",
        "verifier",
        "verificator",
      ].includes(normalizedRole)
        ? []
        : await GetAccountPicRequirementIdsService.execute({
            account_id: accountId,
          });

      if (
        !canViewSecretEntry({
          role: normalizedRole,
          is_secret: true,
          data_requirement_id: submission.data_requirement_id,
          pic_requirement_ids: picRequirementIds,
        })
      )
        throw createError("You cannot view this secret submission.", 403);
    }

    if (normalizedRole === "lecturer") {
      const picRequirementIds =
        await GetAccountPicRequirementIdsService.execute({
          account_id: accountId,
        });
      if (!picRequirementIds.includes(submission.data_requirement_id))
        throw createError(
          "You can only access submissions for requirements linked to your active department.",
          403,
        );
    }

    return submission;
  }
}
