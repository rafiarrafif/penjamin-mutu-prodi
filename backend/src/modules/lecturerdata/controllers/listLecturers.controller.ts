import { handleError } from "../../../helper/errorHandler";
import { successResponse } from "../../../helper/response";
import { listLecturersSchema } from "../schemas/listLecturers.schema";
import { ListLecturersService } from "../services/listLecturers.service";
export abstract class ListLecturersController {
  static async handle({
    body,
    set,
  }: {
    body: unknown;
    set: { status?: number | string };
  }) {
    try {
      const input = listLecturersSchema.parse(body);
      const rows = await ListLecturersService.execute(input);
      return successResponse(
        { set },
        {
          title: "Lecturers retrieved",
          description: "The active lecturer records were retrieved.",
          data: rows,
        },
      );
    } catch (error) {
      return handleError(error, { set });
    }
  }
}
