import { handleError } from "../../../helper/errorHandler";
import { successResponse } from "../../../helper/response";
import type { AppendActionLogService } from "../../logs/services/appendActionLog.service";
import { purgeProgramStudySchema } from "../schemas/purgeProgramStudy.schema";
import { PurgeProgramStudyService } from "../services/purgeProgramStudy.service";

export abstract class PurgeProgramStudyController {
  static async handle(
    {
      body,
      set,
      accountId,
      sessionId,
    }: {
      body: unknown;
      set: { status?: number | string };
      accountId: string;
      sessionId: string;
    },
    actionLogger: AppendActionLogService,
  ) {
    try {
      const input = purgeProgramStudySchema.parse(body);
      const result = await PurgeProgramStudyService.execute(
        input,
        accountId,
        sessionId,
        actionLogger,
      );
      return successResponse(
        { set },
        {
          title: "Program study purged",
          description:
            "The program study was permanently deleted successfully.",
          data: [result],
        },
      );
    } catch (error) {
      return handleError(error, { set });
    }
  }
}
