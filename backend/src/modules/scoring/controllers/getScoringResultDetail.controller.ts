import { handleError } from "../../../helper/errorHandler";
import { successResponse } from "../../../helper/response";
import { getScoringResultDetailSchema } from "../schemas/getScoringResultDetail.schema";
import { GetScoringResultDetailService } from "../services/getScoringResultDetail.service";
export abstract class GetScoringResultDetailController {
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
      const input = getScoringResultDetailSchema.parse(body);
      const row = await GetScoringResultDetailService.execute(
        input,
        accountId,
        accountRole,
      );
      return successResponse(
        { set },
        {
          title: "Scoring result retrieved",
          description: "The scoring result was retrieved successfully.",
          data: [row],
        },
      );
    } catch (error) {
      return handleError(error, { set });
    }
  }
}
