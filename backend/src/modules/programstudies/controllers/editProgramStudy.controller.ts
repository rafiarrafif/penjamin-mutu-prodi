import { handleError } from "../../../helper/errorHandler";
import { successResponse } from "../../../helper/response";
import type { AppendActionLogService } from "../../logs/services/appendActionLog.service";
import { editProgramStudySchema } from "../schemas/editProgramStudy.schema";
import { EditProgramStudyService } from "../services/editProgramStudy.service";

export abstract class EditProgramStudyController {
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
      const input = editProgramStudySchema.parse(body);
      const programStudy = await EditProgramStudyService.execute(
        input,
        accountId,
        sessionId,
        actionLogger,
      );
      return successResponse(
        { set },
        {
          title: "Program study updated",
          description: "The program study was updated successfully.",
          data: [programStudy],
        },
      );
    } catch (error) {
      return handleError(error, { set });
    }
  }
}
