import { GetAccountPicRequirementIdsService } from "../../departments/services/getAccountPicRequirementIds.service";
import type { GetAllSubmissionsInput } from "../schemas/getAllSubmissions.schema";
import { GetAllSubmissionsRepository } from "../repositories/getAllSubmissions.repository";

const PRIVILEGED_SECRET_ROLES = new Set([
  "admin",
  "director",
  "verifier",
  "verificator",
]);

export abstract class GetAllSubmissionsService {
  static async execute(
    input: GetAllSubmissionsInput,
    accountId: string,
    role: string,
  ) {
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
    const picRequirementIds = PRIVILEGED_SECRET_ROLES.has(role.toLowerCase())
      ? []
      : await GetAccountPicRequirementIdsService.execute({
          account_id: accountId,
        });

    return statusFiltered.filter(
      (submission) =>
        submission.entry?.is_secret !== true ||
        PRIVILEGED_SECRET_ROLES.has(role.toLowerCase()) ||
        picRequirementIds.includes(submission.data_requirement_id),
    );
  }
}
