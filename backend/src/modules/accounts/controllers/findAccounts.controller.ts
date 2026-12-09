import { handleError } from "../../../helper/errorHandler";
import { successResponse } from "../../../helper/response";
import { findAccountsSchema } from "../schemas/findAccounts.schema";
import { FindAccountsService } from "../services/findAccounts.service";

export abstract class FindAccountsController {
  static async handle({
    body,
    set,
  }: {
    body: unknown;
    set: { status?: number | string };
  }) {
    try {
      const input = findAccountsSchema.parse(body);
      const accounts = await FindAccountsService.execute(input);
      return successResponse(
        { set },
        {
          title: "Accounts found",
          description: "Matching active accounts were retrieved successfully.",
          data: accounts,
        },
      );
    } catch (error) {
      return handleError(error, { set });
    }
  }
}
