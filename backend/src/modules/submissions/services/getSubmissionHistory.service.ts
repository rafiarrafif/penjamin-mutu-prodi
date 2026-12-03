import { GetAccountPicRequirementIdsService } from "../../departments/services/getAccountPicRequirementIds.service";
import type { GetSubmissionHistoryInput } from "../schemas/getSubmissionHistory.schema";
import { GetSubmissionHistoryRepository } from "../repositories/getSubmissionHistory.repository";

const PRIVILEGED_SECRET_ROLES = new Set([
  "admin",
  "director",
  "verifier",
  "verificator",
]);

export abstract class GetSubmissionHistoryService {
  static async execute(
    input: GetSubmissionHistoryInput,
    accountId: string,
    role: string,
  ) {
    const submissions = await GetSubmissionHistoryRepository.findAll(input);
    if (PRIVILEGED_SECRET_ROLES.has(role.toLowerCase())) return submissions;

    const picRequirementIds = await GetAccountPicRequirementIdsService.execute({
      account_id: accountId,
    });
    return submissions.filter(
      (submission) =>
        submission.entry?.is_secret !== true ||
        picRequirementIds.includes(submission.data_requirement_id),
    );
  }
}
