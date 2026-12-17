import { handleError } from "../../../helper/errorHandler";
import { successResponse } from "../../../helper/response";
import { getDeletedProgramStudiesSchema } from "../schemas/getDeletedProgramStudies.schema";
import { GetDeletedProgramStudiesService } from "../services/getDeletedProgramStudies.service";

export abstract class GetDeletedProgramStudiesController {
  static async handle({
    body,
    set,
  }: {
    body: unknown;
    set: { status?: number | string };
  }) {
    try {
      const input = getDeletedProgramStudiesSchema.parse(body);
      const programStudies =
        await GetDeletedProgramStudiesService.execute(input);
      return successResponse(
        { set },
        {
          title: "Deleted program studies found",
          description:
            "Soft-deleted program studies were retrieved successfully.",
          data: programStudies,
        },
      );
    } catch (error) {
      return handleError(error, { set });
    }
  }
}
