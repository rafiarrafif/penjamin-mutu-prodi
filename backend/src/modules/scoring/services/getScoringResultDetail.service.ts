import type { GetScoringResultDetailInput } from "../schemas/getScoringResultDetail.schema";
import { GetScoringResultDetailRepository } from "../repositories/getScoringResultDetail.repository";
import { GetAccountPicRequirementIdsService } from "../../departments/services/getAccountPicRequirementIds.service";
import { canViewSecretEntry } from "../../../helper/canViewSecretEntry";
export abstract class GetScoringResultDetailService {
  static async execute(
    input: GetScoringResultDetailInput,
    accountId: string,
    role: string,
  ) {
    const row = await GetScoringResultDetailRepository.find(
      input.submission_id,
      input.scoring_method_id,
    );
    if (!row)
      throw Object.assign(new Error("Scoring result not found."), {
        statusCode: 404,
      });
    const isSecret = row.dataSubmission.dataEntry?.isSecret === true;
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
    if (
      !canViewSecretEntry({
        role,
        is_secret: isSecret,
        data_requirement_id: row.dataSubmission.dataRequirementId,
        pic_requirement_ids: picIds,
      })
    )
      throw Object.assign(
        new Error("Forbidden to view secret submission scoring result."),
        { statusCode: 403 },
      );
    if (role.toLowerCase() === "lecturer") {
      if (!picIds.includes(row.dataSubmission.dataRequirementId))
        throw Object.assign(
          new Error(
            "Lecturers may view scoring results only for requirements linked to their active department.",
          ),
          { statusCode: 403 },
        );
    }
    return {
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
    };
  }
}
