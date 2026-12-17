import { handleError } from "../../../helper/errorHandler";
import { successResponse } from "../../../helper/response";
import { getSpecificCategorySchema } from "../schemas/getSpecificCategory.schema";
import { GetSpecificCategoryService } from "../services/getSpecificCategory.service";

export abstract class GetSpecificCategoryController {
  static async handle({
    body,
    set,
  }: {
    body: unknown;
    set: { status?: number | string };
  }) {
    try {
      const input = getSpecificCategorySchema.parse(body);
      const category = await GetSpecificCategoryService.execute(input);
      return successResponse(
        { set },
        {
          status: 200,
          title: "Miniworld category retrieved",
          description:
            "The fixed Miniworld category and its requirements were retrieved.",
          data: [category],
        },
      );
    } catch (error) {
      return handleError(error, { set });
    }
  }
}
