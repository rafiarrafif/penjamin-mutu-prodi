import { handleError } from "../../../helper/errorHandler";
import { successResponse } from "../../../helper/response";
import { getAllSubmissionsSchema } from "../schemas/getAllSubmissions.schema";
import { GetAllSubmissionsService } from "../services/getAllSubmissions.service";

export abstract class GetAllSubmissionsController {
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
      const input = getAllSubmissionsSchema.parse(body);
      const submissions = await GetAllSubmissionsService.execute(
        input,
        accountId,
        accountRole,
      );
      return successResponse(
        { set },
        {
          title: "Submissions found",
          description:
            "The latest matching submissions were retrieved successfully.",
          data: submissions,
        },
      );
    } catch (error) {
      return handleError(error, { set });
    }
  }
}
