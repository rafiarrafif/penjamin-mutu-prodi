import { handleError } from "../../../helper/errorHandler";
import { successResponse } from "../../../helper/response";
import { getScoringMethodListSchema } from "../schemas/getScoringMethodList.schema";
import { GetScoringMethodListService } from "../services/getScoringMethodList.service";
export abstract class GetScoringMethodListController {
  static async handle({
    body,
    set,
  }: {
    body: unknown;
    set: { status?: number | string };
  }) {
    try {
      const input = getScoringMethodListSchema.parse(body);
      const rows = await GetScoringMethodListService.execute(input);
      return successResponse(
        { set },
        {
          title: "Scoring methods retrieved",
          description: "The scoring methods were retrieved successfully.",
          data: rows,
        },
      );
    } catch (error) {
      return handleError(error, { set });
    }
  }
}
