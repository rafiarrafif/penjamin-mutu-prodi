import { GetSpecificCategoryRepository } from "../repositories/getSpecificCategory.repository";
import type { GetSpecificCategoryInput } from "../schemas/getSpecificCategory.schema";

export abstract class GetSpecificCategoryService {
  static async execute(input: GetSpecificCategoryInput) {
    const category = await GetSpecificCategoryRepository.findByCode(
      input.category_code,
    );
    if (!category)
      throw Object.assign(new Error("Miniworld category not found."), {
        statusCode: 404,
      });
    return category;
  }
}
