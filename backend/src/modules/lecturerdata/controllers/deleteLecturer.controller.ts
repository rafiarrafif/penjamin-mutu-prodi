import { handleError } from "../../../helper/errorHandler";
import { successResponse } from "../../../helper/response";
import { deleteLecturerSchema } from "../schemas/deleteLecturer.schema";
import { DeleteLecturerService } from "../services/deleteLecturer.service";
export abstract class DeleteLecturerController {
  static async handle({
    body,
    set,
  }: {
    body: unknown;
    set: { status?: number | string };
  }) {
    try {
      const input = deleteLecturerSchema.parse(body);
      await DeleteLecturerService.execute(input);
      return successResponse(
        { set },
        {
          title: "Lecturer deleted",
          description: "The lecturer record was soft-deleted.",
          data: [{ lecturer_id: input.lecturer_id, deleted: true }],
        },
      );
    } catch (error) {
      return handleError(error, { set });
    }
  }
}
