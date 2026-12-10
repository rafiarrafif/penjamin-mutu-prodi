import { handleError } from "../../../helper/errorHandler";
import { successResponse } from "../../../helper/response";
import { calculateScoringResultSchema } from "../schemas/calculateScoringResult.schema";
import { CalculateScoringResultService } from "../services/calculateScoringResult.service";
export abstract class CalculateScoringResultController {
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
      const input = calculateScoringResultSchema.parse(body);
      const row = await CalculateScoringResultService.execute(
        input,
        accountId,
        sessionId,
        accountRole,
      );
      return successResponse(
        { set },
        {
          status: 202,
          title: "Scoring job started",
          description: "The scoring job is running in the background.",
          data: [row],
        },
      );
    } catch (error) {
      return handleError(error, { set });
    }
  }
}
