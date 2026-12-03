import { handleError } from "../../../helper/errorHandler";
import { successResponse } from "../../../helper/response";
import { reviewSubmissionSchema } from "../schemas/reviewSubmission.schema";
import { ReviewSubmissionService } from "../services/reviewSubmission.service";

export abstract class ReviewSubmissionController {
  static async handle({
    body,
    set,
    accountId,
    sessionId,
  }: {
    body: unknown;
    set: { status?: number | string };
    accountId: string;
    sessionId: string;
  }) {
    try {
      const input = reviewSubmissionSchema.parse(body);
      const submission = await ReviewSubmissionService.execute(
        input,
        accountId,
        sessionId,
      );
      return successResponse(
        { set },
        {
          title: "Submission reviewed",
          description: "The submission review was recorded successfully.",
          data: [submission],
        },
      );
    } catch (error) {
      return handleError(error, { set });
    }
  }
}
