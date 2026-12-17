import { handleError } from "../../../helper/errorHandler";
import { successResponse } from "../../../helper/response";
import { editManualScoringResultSchema } from "../schemas/editManualScoringResult.schema";
import { EditManualScoringResultService } from "../services/editManualScoringResult.service";

export abstract class EditManualScoringResultController {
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
      const input = editManualScoringResultSchema.parse(body);
      const row = await EditManualScoringResultService.execute(
        input,
        accountId,
        sessionId,
        accountRole,
      );
      return successResponse(
        { set },
        {
          title: "Manual scoring result updated",
          description: "The manual scoring result was updated successfully.",
          data: [row],
        },
      );
    } catch (error) {
      return handleError(error, { set });
    }
  }
}
