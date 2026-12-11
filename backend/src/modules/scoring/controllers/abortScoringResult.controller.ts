import { handleError } from "../../../helper/errorHandler";
import { successResponse } from "../../../helper/response";
import { abortScoringResultSchema } from "../schemas/abortScoringResult.schema";
import { AbortScoringResultService } from "../services/abortScoringResult.service";
export abstract class AbortScoringResultController {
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
      const input = abortScoringResultSchema.parse(body);
      const row = await AbortScoringResultService.execute(
        input,
        accountId,
        sessionId,
        accountRole,
      );
      return successResponse(
        { set },
        {
          title: "Scoring job aborted",
          description: "The scoring result was aborted successfully.",
          data: [row],
        },
      );
    } catch (error) {
      return handleError(error, { set });
    }
  }
}
