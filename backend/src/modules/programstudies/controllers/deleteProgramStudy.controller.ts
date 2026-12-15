import { handleError } from "../../../helper/errorHandler";
import { successResponse } from "../../../helper/response";
import type { AppendActionLogService } from "../../logs/services/appendActionLog.service";
import { deleteProgramStudySchema } from "../schemas/deleteProgramStudy.schema";
import { DeleteProgramStudyService } from "../services/deleteProgramStudy.service";

export abstract class DeleteProgramStudyController {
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
      const input = deleteProgramStudySchema.parse(body);
      const programStudy = await DeleteProgramStudyService.execute(
        input,
        accountId,
        sessionId,
        actionLogger,
      );
      return successResponse(
        { set },
        {
          title: "Program study deleted",
          description: "The program study was soft deleted successfully.",
          data: [programStudy],
        },
      );
    } catch (error) {
      return handleError(error, { set });
    }
  }
}
