import type { CalculateScoringResultInput } from "../schemas/calculateScoringResult.schema";
import { CalculateScoringResultRepository } from "../repositories/calculateScoringResult.repository";
import { GetSubmissionForScoringService } from "../../submissions/services/getSubmissionForScoring.service";
import { RunScoringJobService } from "./runScoringJob.service";
import { GetAccountPicRequirementIdsService } from "../../departments/services/getAccountPicRequirementIds.service";
export abstract class CalculateScoringResultService {
  static async execute(
    input: CalculateScoringResultInput,
    accountId: string,
    sessionId: string,
    role: string,
  ) {
    const method = await CalculateScoringResultRepository.findMethod(
      input.scoring_method_id,
    );
    if (!method)
      throw Object.assign(new Error("Scoring method not found."), {
        statusCode: 404,
      });
    const submission = await GetSubmissionForScoringService.execute({
      submission_id: input.submission_id,
    });
    if (!submission)
      throw Object.assign(new Error("Submission not found."), {
        statusCode: 404,
      });
    if (submission.status !== "accept")
      throw Object.assign(
        new Error("Only accepted submissions can be scored."),
        { statusCode: 409 },
      );
    if (submission.data_requirement_id !== method.dataRequirementObjectiveId)
      throw Object.assign(
        new Error(
          "The submission requirement does not match the scoring method objective.",
        ),
        { statusCode: 409 },
      );
    if (!submission.entry || submission.entry.file_type.toLowerCase() !== "csv")
      throw Object.assign(
        new Error("The submission entry must exist and use a CSV file."),
        { statusCode: 409 },
      );
    const submissionRow = await CalculateScoringResultRepository.findSubmission(
      input.submission_id,
    );
    if (!submissionRow)
      throw Object.assign(new Error("Submission not found."), {
        statusCode: 404,
      });
    if (role.toLowerCase() === "lecturer") {
      const requirementIds = await GetAccountPicRequirementIdsService.execute({
        account_id: accountId,
      });
      if (
        !requirementIds.includes(method.dataRequirementObjectiveId) ||
        !requirementIds.includes(submission.data_requirement_id)
      ) {
        throw Object.assign(
          new Error(
            "Lecturers may score only submissions linked to their active department PIC requirements.",
          ),
          { statusCode: 403 },
        );
      }
    }
    const existingResult = await CalculateScoringResultRepository.findResult(
      input.submission_id,
      input.scoring_method_id,
    );
    if (existingResult?.accountIdAssigner)
      throw Object.assign(
        new Error(
          "A manual scoring result exists. Delete it before running automatic calculation.",
        ),
        { statusCode: 409 },
      );
    await CalculateScoringResultRepository.start(
      input.submission_id,
      input.scoring_method_id,
      submissionRow.periodId,
      accountId,
      sessionId,
    );
    RunScoringJobService.start({
      account_id: accountId,
      session_id: sessionId,
      scoring_method_id: input.scoring_method_id,
      submission_id: input.submission_id,
    });
    return {
      submission_id: input.submission_id,
      scoring_method_id: input.scoring_method_id,
      status: "loading",
    };
  }
}
