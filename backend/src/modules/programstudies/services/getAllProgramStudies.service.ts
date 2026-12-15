import type { GetAllProgramStudiesInput } from "../schemas/getAllProgramStudies.schema";
import { GetAllProgramStudiesRepository } from "../repositories/getAllProgramStudies.repository";

export abstract class GetAllProgramStudiesService {
  static execute(input: GetAllProgramStudiesInput) {
    return GetAllProgramStudiesRepository.findAll(input);
  }
}
