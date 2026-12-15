import { deleteStoredFile } from "../../../helper/storage";
import { GetAccountPicRequirementIdsService } from "../../departments/services/getAccountPicRequirementIds.service";
import type { DeleteSubmissionInput } from "../schemas/deleteSubmission.schema";
import { DeleteSubmissionRepository } from "../repositories/deleteSubmission.repository";

export abstract class DeleteSubmissionService {
  static async execute(
    input: DeleteSubmissionInput,
    accountId: string,
    accountRole: string,
    sessionId: string,
  ) {
    const role = accountRole.toLowerCase();
    if (!["lecturer", "admin", "director"].includes(role))
      throw Object.assign(new Error("You cannot delete submissions."), {
        statusCode: 403,
      });

    const submission = await DeleteSubmissionRepository.findById(
      input.submission_id,
    );
    if (!submission)
      throw Object.assign(new Error("Submission not found."), {
        statusCode: 404,
      });
    if (submission.status !== "hold")
      throw Object.assign(new Error("Only hold submissions can be deleted."), {
        statusCode: 409,
      });

    if (role === "lecturer") {
      const creator = await DeleteSubmissionRepository.findCreatorId(
        input.submission_id,
      );
      if (!creator || creator.accountIdRelated !== accountId)
        throw Object.assign(
          new Error("Lecturers may delete only their own submissions."),
          { statusCode: 403 },
        );

      const requirementIds = await GetAccountPicRequirementIdsService.execute({
        account_id: accountId,
      });
      if (!requirementIds.includes(submission.dataRequirementId))
        throw Object.assign(
          new Error(
            "Lecturers may delete only submissions for active PIC requirements.",
          ),
          { statusCode: 403 },
        );
    }

    const deleted = await DeleteSubmissionRepository.softDelete(
      input.submission_id,
      accountId,
      sessionId,
    );
    if (deleted.storage_path) await deleteStoredFile(deleted.storage_path);
    return { submission_id: deleted.id, entry_id: deleted.entry_id };
  }
}
