import { handleError } from "../../../helper/errorHandler";
import { successResponse } from "../../../helper/response";
import { getSpecificRequirementSchema } from "../schemas/getSpecificRequirement.schema";
import { GetSpecificRequirementService } from "../services/getSpecificRequirement.service";

export abstract class GetSpecificRequirementController {
  static async handle({
    body,
    set,
  }: {
    body: unknown;
    set: { status?: number | string };
  }) {
    try {
      const input = getSpecificRequirementSchema.parse(body);
      const requirement = await GetSpecificRequirementService.execute(input);
      return successResponse(
        { set },
        {
          status: 200,
          title: "Miniworld requirement retrieved",
          description: "The fixed Miniworld requirement was retrieved.",
          data: [requirement],
        },
      );
    } catch (error) {
      return handleError(error, { set });
    }
  }
}
