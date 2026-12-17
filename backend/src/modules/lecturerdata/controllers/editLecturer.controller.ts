import { handleError } from "../../../helper/errorHandler";
import { successResponse } from "../../../helper/response";
import { editLecturerSchema } from "../schemas/editLecturer.schema";
import { EditLecturerService } from "../services/editLecturer.service";
export abstract class EditLecturerController {
  static async handle({
    body,
    set,
  }: {
    body: unknown;
    set: { status?: number | string };
  }) {
    try {
      const input = editLecturerSchema.parse(body);
      const row = await EditLecturerService.execute(input);
      return successResponse(
        { set },
        {
          title: "Lecturer updated",
          description: "The lecturer record was updated.",
          data: [row],
        },
      );
    } catch (error) {
      return handleError(error, { set });
    }
  }
}
