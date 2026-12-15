import { handleError } from "../../../helper/errorHandler";
import { successResponse } from "../../../helper/response";
import { createManualScoringResultSchema } from "../schemas/createManualScoringResult.schema";
import { CreateManualScoringResultService } from "../services/createManualScoringResult.service";

export abstract class CreateManualScoringResultController {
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
      const input = createManualScoringResultSchema.parse(body);
      const row = await CreateManualScoringResultService.execute(
        input,
        accountId,
        sessionId,
        accountRole,
      );
      return successResponse(
        { set },
        {
          status: 201,
          title: "Manual scoring result created",
          description: "The manual scoring result was created successfully.",
          data: [row],
        },
      );
    } catch (error) {
      return handleError(error, { set });
    }
  }
}
