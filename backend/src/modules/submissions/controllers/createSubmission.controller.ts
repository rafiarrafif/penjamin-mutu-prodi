import { handleError } from "../../../helper/errorHandler";
import { successResponse } from "../../../helper/response";
import { createSubmissionSchema } from "../schemas/createSubmission.schema";
import { CreateSubmissionService } from "../services/createSubmission.service";

export abstract class CreateSubmissionController {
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
      const input = createSubmissionSchema.parse(body);
      const submission = await CreateSubmissionService.execute(
        input,
        accountId,
        accountRole,
        sessionId,
      );
      return successResponse(
        { set },
        {
          title: "Submission created",
          description:
            "The submission and its entry were created successfully.",
          data: [submission],
        },
      );
    } catch (error) {
      return handleError(error, { set });
    }
  }
}
