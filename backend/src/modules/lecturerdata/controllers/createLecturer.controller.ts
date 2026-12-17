import { handleError } from "../../../helper/errorHandler";
import { successResponse } from "../../../helper/response";
import { createLecturerSchema } from "../schemas/createLecturer.schema";
import { CreateLecturerService } from "../services/createLecturer.service";
export abstract class CreateLecturerController {
  static async handle({
    body,
    set,
  }: {
    body: unknown;
    set: { status?: number | string };
  }) {
    try {
      const input = createLecturerSchema.parse(body);
      const row = await CreateLecturerService.execute(input);
      return successResponse(
        { set },
        {
          status: 201,
          title: "Lecturer created",
          description: "The lecturer record was created.",
          data: [row],
        },
      );
    } catch (error) {
      return handleError(error, { set });
    }
  }
}
