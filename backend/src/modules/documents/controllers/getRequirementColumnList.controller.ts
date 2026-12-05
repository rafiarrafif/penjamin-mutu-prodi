import { handleError } from "../../../helper/errorHandler";
import { successResponse } from "../../../helper/response";
import { getRequirementColumnListSchema } from "../schemas/getRequirementColumnList.schema";
import { GetRequirementColumnListService } from "../services/getRequirementColumnList.service";

export abstract class GetRequirementColumnListController {
  static async handle({
    body,
    set,
  }: {
    body: unknown;
    set: { status?: number | string };
  }) {
    try {
      const input = getRequirementColumnListSchema.parse(body);
      const columns = await GetRequirementColumnListService.execute(
        input.data_requirement_id,
      );
      return successResponse(
        { set },
        {
          title: "Requirement columns retrieved",
          description:
            "The requirement template columns were retrieved successfully.",
          data: [columns],
        },
      );
    } catch (error) {
      return handleError(error, { set });
    }
  }
}
