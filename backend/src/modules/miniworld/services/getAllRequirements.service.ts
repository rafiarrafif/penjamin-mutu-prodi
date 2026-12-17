import { GetAllRequirementsRepository } from "../repositories/getAllRequirements.repository";
import type { GetAllRequirementsInput } from "../schemas/getAllRequirements.schema";

export abstract class GetAllRequirementsService {
  static execute(input: GetAllRequirementsInput) {
    return GetAllRequirementsRepository.findAll(input);
  }
}
