import { handleError } from "../../../helper/errorHandler";
import { successResponse } from "../../../helper/response";
import { purgeFromAdminSchema } from "../schemas/purgeFromAdmin.schema";
import type { PurgeFromAdminService } from "../services/purgeFromAdmin.service";

interface PurgeFromAdminControllerContext {
  body: unknown;
  set: { status?: number | string };
  accountId: string;
  sessionId: string;
}

export class PurgeFromAdminController {
  constructor(private readonly service: PurgeFromAdminService) {}

  async handle({
    body,
    set,
    accountId,
    sessionId,
  }: PurgeFromAdminControllerContext) {
    try {
      const parsedBody = purgeFromAdminSchema.safeParse(body);
      if (!parsedBody.success) return handleError(parsedBody.error, { set });

      await this.service.execute(parsedBody.data, accountId, sessionId);
      return successResponse(
        { set },
        {
          title: "Account purged",
          description: "The user's data has been permanently deleted.",
        },
      );
    } catch (error) {
      return handleError(error, { set });
    }
  }
}
