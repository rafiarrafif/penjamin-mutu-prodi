import { handleError } from "../../../helper/errorHandler";
import { successResponse } from "../../../helper/response";
import { setEntrySecretSchema } from "../schemas/setEntrySecret.schema";
import { SetEntrySecretService } from "../services/setEntrySecret.service";

export abstract class SetEntrySecretController {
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
      const input = setEntrySecretSchema.parse(body);
      const result = await SetEntrySecretService.execute(
        input,
        accountId,
        sessionId,
      );
      return successResponse(
        { set },
        {
          title: "Entry visibility updated",
          description: "The entry secret flag was updated successfully.",
          data: [result],
        },
      );
    } catch (error) {
      return handleError(error, { set });
    }
  }
}
