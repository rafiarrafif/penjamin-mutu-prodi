import { handleError } from "../../../helper/errorHandler";
import { successResponse } from "../../../helper/response";
import { getDeletedAccountsSchema } from "../schemas/getDeletedAccounts.schema";
import { GetDeletedAccountsService } from "../services/getDeletedAccounts.service";

export abstract class GetDeletedAccountsController {
  static async handle({
    body,
    set,
  }: {
    body: unknown;
    set: { status?: number | string };
  }) {
    try {
      const input = getDeletedAccountsSchema.parse(body);
      const accounts = await GetDeletedAccountsService.execute(input);
      return successResponse(
        { set },
        {
          title: "Deleted accounts found",
          description: "Soft-deleted accounts were retrieved successfully.",
          data: accounts,
        },
      );
    } catch (error) {
      return handleError(error, { set });
    }
  }
}
