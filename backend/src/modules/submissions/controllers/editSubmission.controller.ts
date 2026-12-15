import { handleError } from "../../../helper/errorHandler";
import { successResponse } from "../../../helper/response";
import { editSubmissionSchema } from "../schemas/editSubmission.schema";
import { EditSubmissionService } from "../services/editSubmission.service";

export abstract class EditSubmissionController {
  static async handle({
    body,
    set,
    accountId,
    accountRole,
    sessionId,
  }: {
    body: unknown;
    set: { status?: number | string };
    accountId: string;
    accountRole: string;
    sessionId: string;
  }) {
    try {
      const input = editSubmissionSchema.parse(body);
      const submission = await EditSubmissionService.execute(
        input,
        accountId,
        accountRole,
        sessionId,
      );
      return successResponse(
        { set },
        {
          title: "Submission updated",
          description: "The submission was updated successfully.",
          data: [submission],
        },
      );
    } catch (error) {
      return handleError(error, { set });
    }
  }
}
