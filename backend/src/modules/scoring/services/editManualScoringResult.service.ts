import type { EditManualScoringResultInput } from "../schemas/editManualScoringResult.schema";
import { EditManualScoringResultRepository } from "../repositories/editManualScoringResult.repository";
import { GetAccountPicRequirementIdsService } from "../../departments/services/getAccountPicRequirementIds.service";

export abstract class EditManualScoringResultService {
  static async execute(
    input: EditManualScoringResultInput,
    accountId: string,
    sessionId: string,
    role: string,
  ) {
    const method = await EditManualScoringResultRepository.findMethod(
      input.scoring_method_id,
    );
    if (!method)
      throw Object.assign(new Error("Scoring method not found."), {
        statusCode: 404,
      });

    const submission = await EditManualScoringResultRepository.findSubmission(
      input.data_submission_id,
    );
    if (!submission)
      throw Object.assign(new Error("Submission not found."), {
        statusCode: 404,
      });

    if (submission.status !== "accept")
      throw Object.assign(
        new Error("Only accepted submissions can be scored."),
        { statusCode: 409 },
      );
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
          new Error(
            "Lecturers may manually edit only active PIC requirements.",
          ),
          { statusCode: 403 },
        );
    }

    const existing = await EditManualScoringResultRepository.findResult(
      input.data_submission_id,
      input.scoring_method_id,
      input.period_id,
    );
    if (!existing)
      throw Object.assign(new Error("Scoring result not found."), {
        statusCode: 404,
      });
    if (existing.accountIdAssigner === null)
      throw Object.assign(
        new Error(
          "Automatically calculated scoring results must use the result delete endpoint.",
        ),
        { statusCode: 409 },
      );

    return EditManualScoringResultRepository.update(
      input.data_submission_id,
      input.scoring_method_id,
      input.period_id,
      input.result,
      input.description,
      accountId,
      sessionId,
    );
  }
}
