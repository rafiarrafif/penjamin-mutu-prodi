import { handleError } from "../../../helper/errorHandler";
import { successResponse } from "../../../helper/response";
import { deleteScoringMethodSchema } from "../schemas/deleteScoringMethod.schema";
import { DeleteScoringMethodService } from "../services/deleteScoringMethod.service";
export abstract class DeleteScoringMethodController {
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
      const input = deleteScoringMethodSchema.parse(body);
      const row = await DeleteScoringMethodService.execute(
        input,
        accountId,
        sessionId,
        accountRole,
      );
      return successResponse(
        { set },
        {
          title: "Scoring method deleted",
          description: "The scoring method was deleted successfully.",
          data: [row],
        },
      );
    } catch (error) {
      return handleError(error, { set });
    }
  }
}
