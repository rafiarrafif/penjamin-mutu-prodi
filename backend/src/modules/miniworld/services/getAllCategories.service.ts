import { GetAllCategoriesRepository } from "../repositories/getAllCategories.repository";

export abstract class GetAllCategoriesService {
  static execute() {
    return GetAllCategoriesRepository.findAll();
  }
}
