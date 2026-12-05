import { handleError } from "../../../helper/errorHandler";
import { successResponse } from "../../../helper/response";
import { editRequirementColumnsSchema } from "../schemas/editRequirementColumns.schema";
import { EditRequirementColumnsService } from "../services/editRequirementColumns.service";
export abstract class EditRequirementColumnsController {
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
      const input = editRequirementColumnsSchema.parse(body);
      const columns = await EditRequirementColumnsService.execute(
        input,
        accountId,
        sessionId,
      );
      return successResponse(
        { set },
        {
          title: "Requirement columns updated",
          description: "The requirement template was replaced successfully.",
          data: [columns],
        },
      );
    } catch (error) {
      return handleError(error, { set });
    }
  }
}
