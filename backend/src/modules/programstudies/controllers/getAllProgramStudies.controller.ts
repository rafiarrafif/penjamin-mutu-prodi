import { handleError } from "../../../helper/errorHandler";
import { successResponse } from "../../../helper/response";
import { getAllProgramStudiesSchema } from "../schemas/getAllProgramStudies.schema";
import { GetAllProgramStudiesService } from "../services/getAllProgramStudies.service";

export abstract class GetAllProgramStudiesController {
  static async handle({
    body,
    set,
  }: {
    body: unknown;
    set: { status?: number | string };
  }) {
    try {
      const input = getAllProgramStudiesSchema.parse(body);
      const programStudies = await GetAllProgramStudiesService.execute(input);
      return successResponse(
        { set },
        {
          title: "Program studies found",
          description: "Active program studies were retrieved successfully.",
          data: programStudies,
        },
      );
    } catch (error) {
      return handleError(error, { set });
    }
  }
}
