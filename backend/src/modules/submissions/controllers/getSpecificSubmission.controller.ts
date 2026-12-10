import { handleError } from "../../../helper/errorHandler";
import { successResponse } from "../../../helper/response";
import { getSpecificSubmissionSchema } from "../schemas/getSpecificSubmission.schema";
import { GetSpecificSubmissionService } from "../services/getSpecificSubmission.service";

export abstract class GetSpecificSubmissionController {
  static async handle({
    body,
    set,
    accountId,
    accountRole,
  }: {
    body: unknown;
    set: { status?: number | string };
    accountId: string | null;
    accountRole: string | null;
  }) {
    try {
      const input = getSpecificSubmissionSchema.parse(body);
      const submission = await GetSpecificSubmissionService.execute(
        input.submission_id,
        accountId,
        accountRole,
      );
      return successResponse(
        { set },
        {
          title: "Submission found",
          description:
            "The submission and its entry metadata were retrieved successfully.",
          data: [submission],
        },
      );
    } catch (error) {
      return handleError(error, { set });
    }
  }
}
