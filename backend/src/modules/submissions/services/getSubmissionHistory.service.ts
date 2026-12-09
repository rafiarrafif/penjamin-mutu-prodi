import { canViewSecretEntry } from "../../../helper/canViewSecretEntry";
import { GetAccountPicRequirementIdsService } from "../../departments/services/getAccountPicRequirementIds.service";
import type { GetSubmissionHistoryInput } from "../schemas/getSubmissionHistory.schema";
import { GetSubmissionHistoryRepository } from "../repositories/getSubmissionHistory.repository";

function createError(message: string, statusCode: number): Error {
  return Object.assign(new Error(message), { statusCode });
}

export abstract class GetSubmissionHistoryService {
  static async execute(
    input: GetSubmissionHistoryInput,
    accountId: string,
    role: string,
  ) {
    const normalizedRole = role.toLowerCase();
    if (!["lecturer", "admin", "director"].includes(normalizedRole))
      throw createError("You cannot access submission history.", 403);

    const submissions = await GetSubmissionHistoryRepository.findAll(input);
    const picRequirementIds = ["admin", "director"].includes(normalizedRole)
      ? []
      : await GetAccountPicRequirementIdsService.execute({
          account_id: accountId,
        });

    return submissions.filter((submission) =>
      canViewSecretEntry({
        role: normalizedRole,
        is_secret: submission.entry?.is_secret === true,
        data_requirement_id: submission.data_requirement_id,
        pic_requirement_ids: picRequirementIds,
      }),
    );
  }
}
