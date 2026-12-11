import type { z } from "zod";
import { AbortScoringResultRepository } from "../repositories/abortScoringResult.repository";
import {
  abortScoringJob,
  buildScoringJobKey,
} from "../../../helper/scoringJobRegistry";
import { GetAccountPicRequirementIdsService } from "../../departments/services/getAccountPicRequirementIds.service";
export abstract class AbortScoringResultService {
  static async execute(
    input: { scoring_method_id: string; submission_id: string },
    accountId: string,
    sessionId: string,
    role: string,
  ) {
    const row = await AbortScoringResultRepository.find(
      input.submission_id,
      input.scoring_method_id,
    );
    if (!row)
      throw Object.assign(new Error("Scoring result not found."), {
        statusCode: 404,
      });
    if (row.status !== "loading")
      throw Object.assign(new Error("Scoring result is not loading."), {
        statusCode: 409,
      });
    if (role.toLowerCase() === "lecturer") {
      const picRequirementIds =
        await GetAccountPicRequirementIdsService.execute({
          account_id: accountId,
        });
      const submissionRequirementId = row.dataSubmission.dataRequirementId;
      const methodRequirementId = row.scoringMethod.dataRequirementObjectiveId;
      if (
        !picRequirementIds.includes(submissionRequirementId) ||
        !picRequirementIds.includes(methodRequirementId)
      ) {
        throw Object.assign(
          new Error(
            "Lecturers may abort only scoring jobs linked to their active department PIC requirements.",
          ),
          { statusCode: 403 },
        );
      }
    }
    const updated = await AbortScoringResultRepository.abort(
      input.submission_id,
      input.scoring_method_id,
      accountId,
      sessionId,
    );
    if (updated.count === 0)
      throw Object.assign(new Error("The scoring job has already finished."), {
        statusCode: 409,
      });
    abortScoringJob(
      buildScoringJobKey(input.submission_id, input.scoring_method_id),
    );
    return {
      submission_id: input.submission_id,
      scoring_method_id: input.scoring_method_id,
      status: "failed",
    };
  }
}
