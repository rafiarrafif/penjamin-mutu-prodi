import { handleError } from "../../../helper/errorHandler";
import { successResponse } from "../../../helper/response";
import { downloadRequirementColumnsSchema } from "../schemas/downloadRequirementColumns.schema";
import { DownloadRequirementColumnsService } from "../services/downloadRequirementColumns.service";

export abstract class DownloadRequirementColumnsController {
  static async handle({
    body,
    set,
  }: {
    body: unknown;
    set: { status?: number | string };
  }) {
    try {
      const input = downloadRequirementColumnsSchema.parse(body);
      const file = await DownloadRequirementColumnsService.execute(input);
      return successResponse(
        { set },
        {
          title: "Requirement template ready",
          description:
            "The ordered template column names are ready as a CSV file.",
          data: [file],
        },
      );
    } catch (error) {
      return handleError(error, { set });
    }
  }
}
