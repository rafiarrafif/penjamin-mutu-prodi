import { handleError } from "../../../helper/errorHandler";
import { successResponse } from "../../../helper/response";
import { downloadEntrySchema } from "../schemas/downloadEntry.schema";
import { DownloadEntryService } from "../services/downloadEntry.service";

export abstract class DownloadEntryController {
  static async handle({
    body,
    set,
    accountId,
    accountRole,
  }: {
    body: unknown;
    set: { status?: number | string };
    accountId: string;
    accountRole: string;
  }) {
    try {
      const input = downloadEntrySchema.parse(body);
      const file = await DownloadEntryService.execute(
        input,
        accountId,
        accountRole,
      );
      return successResponse(
        { set },
        {
          title: "Entry file ready",
          description: "The requested file is available as base64 data.",
          data: [file],
        },
      );
    } catch (error) {
      return handleError(error, { set });
    }
  }
}
