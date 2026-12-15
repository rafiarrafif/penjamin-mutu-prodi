import { handleError } from "../../../helper/errorHandler";
import { successResponse } from "../../../helper/response";
import { getAllActionLogsSchema } from "../schemas/getAllActionLogs.schema";
import { GetAllActionLogsService } from "../services/getAllActionLogs.service";

export abstract class GetAllActionLogsController {
  static async handle({
    body,
    set,
  }: {
    body: unknown;
    set: { status?: number | string };
  }) {
    try {
      const input = getAllActionLogsSchema.parse(body);
      const logs = await GetAllActionLogsService.execute(input);
      return successResponse(
        { set },
        {
          title: "Action logs found",
          description: "The requested action logs were retrieved successfully.",
          data: logs,
        },
      );
    } catch (error) {
      return handleError(error, { set });
    }
  }
}
