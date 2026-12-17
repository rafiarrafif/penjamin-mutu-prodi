import { handleError } from "../../../helper/errorHandler";
import { successResponse } from "../../../helper/response";
import { getAllCategoriesSchema } from "../schemas/getAllCategories.schema";
import { GetAllCategoriesService } from "../services/getAllCategories.service";

export abstract class GetAllCategoriesController {
  static async handle({
    body,
    set,
  }: {
    body: unknown;
    set: { status?: number | string };
  }) {
    try {
      getAllCategoriesSchema.parse(body);
      const categories = await GetAllCategoriesService.execute();
      return successResponse(
        { set },
        {
          status: 200,
          title: "Miniworld categories retrieved",
          description:
            "The fixed Miniworld categories and active requirements were retrieved.",
          data: categories,
        },
      );
    } catch (error) {
      return handleError(error, { set });
    }
  }
}
