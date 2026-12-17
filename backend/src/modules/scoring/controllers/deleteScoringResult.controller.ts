import { handleError } from "../../../helper/errorHandler";
import { successResponse } from "../../../helper/response";
import { deleteScoringResultSchema } from "../schemas/deleteScoringResult.schema";
import { DeleteScoringResultService } from "../services/deleteScoringResult.service";

export abstract class DeleteScoringResultController {
  static async handle({
    body,
    set,
    accountId,
    sessionId,
    accountRole,
  }: {
    body: unknown;
    set: { status?: number | string };
    accountId: string;
    sessionId: string;
    accountRole: string;
  }) {
    try {
      const input = deleteScoringResultSchema.parse(body);
      const row = await DeleteScoringResultService.execute(
        input,
        accountId,
        sessionId,
        accountRole,
      );
      return successResponse(
        { set },
        {
          title: "Scoring result deleted",
          description:
            "The manual or automatic scoring result was deleted successfully.",
          data: [row],
        },
      );
    } catch (error) {
      return handleError(error, { set });
    }
  }
}
