import { handleError } from "../../../helper/errorHandler";
import { successResponse } from "../../../helper/response";
import { deleteRequirementColumnsSchema } from "../schemas/deleteRequirementColumns.schema";
import { DeleteRequirementColumnsService } from "../services/deleteRequirementColumns.service";
export abstract class DeleteRequirementColumnsController {
  static async handle({
    body,
    set,
    accountId,
    sessionId,
  }: {
    body: unknown;
    set: { status?: number | string };
    accountId: string;
    sessionId: string;
  }) {
    try {
      const input = deleteRequirementColumnsSchema.parse(body);
      const result = await DeleteRequirementColumnsService.execute(
        input,
        accountId,
        sessionId,
      );
      return successResponse(
        { set },
        {
          title: "Requirement columns deleted",
          description: "The requirement template was deleted successfully.",
          data: [result],
        },
      );
    } catch (error) {
      return handleError(error, { set });
    }
  }
}
