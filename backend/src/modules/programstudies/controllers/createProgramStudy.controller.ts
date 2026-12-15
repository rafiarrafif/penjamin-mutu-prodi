import { handleError } from "../../../helper/errorHandler";
import { successResponse } from "../../../helper/response";
import type { AppendActionLogService } from "../../logs/services/appendActionLog.service";
import { createProgramStudySchema } from "../schemas/createProgramStudy.schema";
import { CreateProgramStudyService } from "../services/createProgramStudy.service";

export abstract class CreateProgramStudyController {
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
      const input = createProgramStudySchema.parse(body);
      const programStudy = await CreateProgramStudyService.execute(
        input,
        accountId,
        sessionId,
        actionLogger,
      );
      return successResponse(
        { set },
        {
          status: 201,
          title: "Program study created",
          description: "The program study was created successfully.",
          data: [programStudy],
        },
      );
    } catch (error) {
      return handleError(error, { set });
    }
  }
}
