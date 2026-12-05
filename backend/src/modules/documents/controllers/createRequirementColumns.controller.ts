import { handleError } from "../../../helper/errorHandler";
import { successResponse } from "../../../helper/response";
import { createRequirementColumnsSchema } from "../schemas/createRequirementColumns.schema";
import { CreateRequirementColumnsService } from "../services/createRequirementColumns.service";

export abstract class CreateRequirementColumnsController {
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
      const input = createRequirementColumnsSchema.parse(body);
      const columns = await CreateRequirementColumnsService.execute(
        input,
        accountId,
        sessionId,
      );
      return successResponse(
        { set },
        {
          title: "Requirement columns created",
          description: "The requirement template was created successfully.",
          data: [columns],
        },
      );
    } catch (error) {
      return handleError(error, { set });
    }
  }
}
