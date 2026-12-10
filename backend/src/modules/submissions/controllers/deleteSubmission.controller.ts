import { handleError } from "../../../helper/errorHandler";
import { successResponse } from "../../../helper/response";
import { deleteSubmissionSchema } from "../schemas/deleteSubmission.schema";
import { DeleteSubmissionService } from "../services/deleteSubmission.service";

export abstract class DeleteSubmissionController {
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
      const input = deleteSubmissionSchema.parse(body);
      const result = await DeleteSubmissionService.execute(
        input,
        accountId,
        accountRole,
        sessionId,
      );
      return successResponse(
        { set },
        {
          title: "Submission deleted",
          description: "The submission was soft-deleted successfully.",
          data: [result],
        },
      );
    } catch (error) {
      return handleError(error, { set });
    }
  }
}
