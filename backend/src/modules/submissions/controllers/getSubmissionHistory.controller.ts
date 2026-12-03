import { handleError } from "../../../helper/errorHandler";
import { successResponse } from "../../../helper/response";
import { getSubmissionHistorySchema } from "../schemas/getSubmissionHistory.schema";
import { GetSubmissionHistoryService } from "../services/getSubmissionHistory.service";

export abstract class GetSubmissionHistoryController {
  static async handle({
    body,
    set,
    accountId,
    accountRole,
  }: {
    body: unknown;
    set: { status?: number | string };
    accountId: string;
    accountRole: string;
  }) {
    try {
      const input = getSubmissionHistorySchema.parse(body);
      const submissions = await GetSubmissionHistoryService.execute(
        input,
        accountId,
        accountRole,
      );
      return successResponse(
        { set },
        {
          title: "Submission history found",
          description:
            "The visible submission versions were retrieved successfully.",
          data: submissions,
        },
      );
    } catch (error) {
      return handleError(error, { set });
    }
  }
}
