import { handleError } from "../../../helper/errorHandler";
import { successResponse } from "../../../helper/response";
import { editScoringMethodSchema } from "../schemas/editScoringMethod.schema";
import { EditScoringMethodService } from "../services/editScoringMethod.service";
export abstract class EditScoringMethodController {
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
      const input = editScoringMethodSchema.parse(body);
      const row = await EditScoringMethodService.execute(
        input,
        accountId,
        sessionId,
        accountRole,
      );
      return successResponse(
        { set },
        {
          title: "Scoring method updated",
          description: "The scoring method was updated successfully.",
          data: [row],
        },
      );
    } catch (error) {
      return handleError(error, { set });
    }
  }
}
