import { handleError } from "../../../helper/errorHandler";
import { successResponse } from "../../../helper/response";
import { getSpecificProgramStudySchema } from "../schemas/getSpecificProgramStudy.schema";
import { GetSpecificProgramStudyService } from "../services/getSpecificProgramStudy.service";

export abstract class GetSpecificProgramStudyController {
  static async handle({
    body,
    set,
  }: {
    body: unknown;
    set: { status?: number | string };
  }) {
    try {
      const input = getSpecificProgramStudySchema.parse(body);
      const programStudy = await GetSpecificProgramStudyService.execute(input);
      return successResponse(
        { set },
        {
          title: "Program study found",
          description:
            "The program study and its active submissions were retrieved successfully.",
          data: [programStudy],
        },
      );
    } catch (error) {
      return handleError(error, { set });
    }
  }
}
