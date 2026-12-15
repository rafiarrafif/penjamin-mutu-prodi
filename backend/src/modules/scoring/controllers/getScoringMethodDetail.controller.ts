import { handleError } from "../../../helper/errorHandler";
import { successResponse } from "../../../helper/response";
import { getScoringMethodDetailSchema } from "../schemas/getScoringMethodDetail.schema";
import { GetScoringMethodDetailService } from "../services/getScoringMethodDetail.service";
export abstract class GetScoringMethodDetailController {
  static async handle({
    body,
    set,
  }: {
    body: unknown;
    set: { status?: number | string };
  }) {
    try {
      const input = getScoringMethodDetailSchema.parse(body);
      const row = await GetScoringMethodDetailService.execute(input);
      return successResponse(
        { set },
        {
          title: "Scoring method retrieved",
          description: "The scoring method was retrieved successfully.",
          data: [row],
        },
      );
    } catch (error) {
      return handleError(error, { set });
    }
  }
}
