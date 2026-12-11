import { canViewSecretEntry } from "../../../helper/canViewSecretEntry";
import { GetAccountPicRequirementIdsService } from "../../departments/services/getAccountPicRequirementIds.service";
import type { GetAllSubmissionsInput } from "../schemas/getAllSubmissions.schema";
import { GetAllSubmissionsRepository } from "../repositories/getAllSubmissions.repository";

function createError(message: string, statusCode: number): Error {
  return Object.assign(new Error(message), { statusCode });
}

export abstract class GetAllSubmissionsService {
  static async execute(
    input: GetAllSubmissionsInput,
    accountId: string,
    role: string,
  ) {
    const normalizedRole = role.toLowerCase();
    if (
      !["lecturer", "verifier", "verificator", "admin", "director"].includes(
        normalizedRole,
      )
    )
      throw createError("You cannot access submissions.", 403);

    const submissions = await GetAllSubmissionsRepository.findAll(input);
    const latestByRequirementAndPeriod = new Map<
      string,
      (typeof submissions)[number]
    >();
    for (const submission of submissions) {
      const key = `${submission.data_requirement_id}:${submission.period_id}`;
      if (!latestByRequirementAndPeriod.has(key))
        latestByRequirementAndPeriod.set(key, submission);
    }

    const latest = [...latestByRequirementAndPeriod.values()];
    const statusFiltered = input.status
      ? latest.filter((submission) => submission.status === input.status)
      : latest;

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

    const scoped =
      normalizedRole === "lecturer"
        ? statusFiltered.filter((submission) =>
            picRequirementIds.includes(submission.data_requirement_id),
          )
        : statusFiltered;

    return scoped.filter((submission) =>
      canViewSecretEntry({
        role: normalizedRole,
        is_secret: submission.entry?.is_secret === true,
        data_requirement_id: submission.data_requirement_id,
        pic_requirement_ids: picRequirementIds,
      }),
    );
  }
}
