import type { GetScoringResultListInput } from "../schemas/getScoringResultList.schema";
import { GetScoringResultListRepository } from "../repositories/getScoringResultList.repository";
import { GetAccountPicRequirementIdsService } from "../../departments/services/getAccountPicRequirementIds.service";
import { canViewSecretEntry } from "../../../helper/canViewSecretEntry";
export abstract class GetScoringResultListService {
  static async execute(
    input: GetScoringResultListInput,
    accountId: string,
    role: string,
  ) {
    const rows = await GetScoringResultListRepository.findAll(input);
    const privileged = [
      "admin",
      "director",
      "verifier",
      "verificator",
    ].includes(role.toLowerCase());
    const picIds = privileged
      ? []
      : await GetAccountPicRequirementIdsService.execute({
          account_id: accountId,
        });
    return rows
      .filter(
        (row) =>
          role.toLowerCase() !== "lecturer" ||
          picIds.includes(row.dataSubmission.dataRequirementId),
      )
      .filter((row) =>
        canViewSecretEntry({
          role,
          is_secret: row.dataSubmission.dataEntry?.isSecret === true,
          data_requirement_id: row.dataSubmission.dataRequirementId,
          pic_requirement_ids: picIds,
        }),
      )
      .map((row) => ({
        submission_id: row.dataSubmissionId,
        scoring_method_id: row.scoringMethodId,
        result: row.status === "loading" ? null : row.result,
        status: row.status,
        created_at: row.createdAt,
        updated_at: row.updatedAt,
        method: {
          id: row.scoringMethod.id,
          name: row.scoringMethod.name,
          success_rate: row.scoringMethod.successRate?.toString() ?? null,
        },
        submission: {
          id: row.dataSubmission.id,
          data_requirement_id: row.dataSubmission.dataRequirementId,
          period_id: row.dataSubmission.periodId,
          status: row.dataSubmission.status,
        },
      }));
  }
}
