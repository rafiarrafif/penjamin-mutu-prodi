import type { DeleteScoringResultInput } from "../schemas/deleteScoringResult.schema";
import { DeleteScoringResultRepository } from "../repositories/deleteScoringResult.repository";
import { GetAccountPicRequirementIdsService } from "../../departments/services/getAccountPicRequirementIds.service";

export abstract class DeleteScoringResultService {
  static async execute(
    input: DeleteScoringResultInput,
    accountId: string,
    sessionId: string,
    role: string,
  ) {
    const method = await DeleteScoringResultRepository.findMethod(
      input.scoring_method_id,
    );
    if (!method)
      throw Object.assign(new Error("Scoring method not found."), {
        statusCode: 404,
      });

    const submission = await DeleteScoringResultRepository.findSubmission(
      input.data_submission_id,
    );
    if (!submission)
      throw Object.assign(new Error("Submission not found."), {
        statusCode: 404,
      });

    if (submission.periodId !== input.period_id)
      throw Object.assign(
        new Error("The period does not match the submission period."),
        { statusCode: 409 },
      );
    if (submission.dataRequirementId !== method.dataRequirementObjectiveId)
      throw Object.assign(
        new Error(
          "The submission requirement does not match the scoring method objective.",
        ),
        { statusCode: 409 },
      );

    if (role.toLowerCase() === "lecturer") {
      const requirementIds = await GetAccountPicRequirementIdsService.execute({
        account_id: accountId,
      });
      if (!requirementIds.includes(method.dataRequirementObjectiveId))
        throw Object.assign(
          new Error("Lecturers may delete only active PIC scoring results."),
          { statusCode: 403 },
        );
    }

    const existing = await DeleteScoringResultRepository.findResult(
      input.data_submission_id,
      input.scoring_method_id,
      input.period_id,
    );
    if (!existing)
      throw Object.assign(new Error("Scoring result not found."), {
        statusCode: 404,
      });

    return DeleteScoringResultRepository.delete(
      input.data_submission_id,
      input.scoring_method_id,
      input.period_id,
      accountId,
      sessionId,
    );
  }
}
