import { handleError } from "../../../helper/errorHandler";
import { successResponse } from "../../../helper/response";
import {
  restoreAccountQuerySchema,
  restoreAccountSchema,
} from "../schemas/restoreAccount.schema";
import type { RestoreAccountService } from "../services/restoreAccount.service";

interface RestoreAccountControllerContext {
  body: unknown;
  query: unknown;
  set: { status?: number | string };
  accountId: string;
  sessionId: string;
}

export class RestoreAccountController {
  constructor(private readonly service: RestoreAccountService) {}

  async handle({
    body,
    query,
    set,
    accountId,
    sessionId,
  }: RestoreAccountControllerContext) {
    try {
      const parsedBody = restoreAccountSchema.safeParse(body);
      if (!parsedBody.success) return handleError(parsedBody.error, { set });

      const parsedQuery = restoreAccountQuerySchema.safeParse(query);
      if (!parsedQuery.success) return handleError(parsedQuery.error, { set });

      const account = await this.service.execute(
        parsedQuery.data,
        accountId,
        sessionId,
      );
      return successResponse(
        { set },
        {
          title: "Account restored",
          description: "The soft-deleted account was restored successfully.",
          data: [account],
        },
      );
    } catch (error) {
      return handleError(error, { set });
    }
  }
}
