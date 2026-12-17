import { handleError } from "../../../helper/errorHandler";
import { successResponse } from "../../../helper/response";
import { getAllRequirementsSchema } from "../schemas/getAllRequirements.schema";
import { GetAllRequirementsService } from "../services/getAllRequirements.service";

export abstract class GetAllRequirementsController {
  static async handle({
    body,
    set,
  }: {
    body: unknown;
    set: { status?: number | string };
  }) {
    try {
      const input = getAllRequirementsSchema.parse(body);
      const requirements = await GetAllRequirementsService.execute(input);
      return successResponse(
        { set },
        {
          status: 200,
          title: "Miniworld requirements retrieved",
          description: "The fixed Miniworld requirements were retrieved.",
          data: requirements,
        },
      );
    } catch (error) {
      return handleError(error, { set });
    }
  }
}
