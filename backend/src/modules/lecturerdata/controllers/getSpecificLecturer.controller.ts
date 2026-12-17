import { handleError } from "../../../helper/errorHandler";
import { successResponse } from "../../../helper/response";
import { getSpecificLecturerSchema } from "../schemas/getSpecificLecturer.schema";
import { GetSpecificLecturerService } from "../services/getSpecificLecturer.service";
export abstract class GetSpecificLecturerController {
  static async handle({
    body,
    set,
  }: {
    body: unknown;
    set: { status?: number | string };
  }) {
    try {
      const input = getSpecificLecturerSchema.parse(body);
      const row = await GetSpecificLecturerService.execute(input);
      return successResponse(
        { set },
        {
          title: "Lecturer retrieved",
          description: "The lecturer record was retrieved.",
          data: [row],
        },
      );
    } catch (error) {
      return handleError(error, { set });
    }
  }
}
