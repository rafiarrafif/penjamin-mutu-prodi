import { handleError } from "../../../helper/errorHandler";
import { successResponse } from "../../../helper/response";
import { createScoringMethodSchema } from "../schemas/createScoringMethod.schema";
import { CreateScoringMethodService } from "../services/createScoringMethod.service";
export abstract class CreateScoringMethodController {
  static async handle({
    body,
    set,
    accountId,
    accountRole,
    sessionId,
  }: {
    body: unknown;
    set: { status?: number | string };
    accountId: string;
    accountRole: string;
    sessionId: string;
  }) {
    try {
      const input = createScoringMethodSchema.parse(body);
      const method = await CreateScoringMethodService.execute(
        input,
        accountId,
        sessionId,
        accountRole,
      );
      return successResponse(
        { set },
        {
          title: "Scoring method created",
          description: "The scoring method was created successfully.",
          data: [method],
        },
      );
    } catch (error) {
      return handleError(error, { set });
    }
  }
}
