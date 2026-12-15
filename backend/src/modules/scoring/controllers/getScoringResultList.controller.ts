import { handleError } from "../../../helper/errorHandler";
import { successResponse } from "../../../helper/response";
import { getScoringResultListSchema } from "../schemas/getScoringResultList.schema";
import { GetScoringResultListService } from "../services/getScoringResultList.service";
export abstract class GetScoringResultListController {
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
      const input = getScoringResultListSchema.parse(body);
      const rows = await GetScoringResultListService.execute(
        input,
        accountId,
        accountRole,
      );
      return successResponse(
        { set },
        {
          title: "Scoring results retrieved",
          description: "The scoring results were retrieved successfully.",
          data: rows,
        },
      );
    } catch (error) {
      return handleError(error, { set });
    }
  }
}
