import type { GetDeletedProgramStudiesInput } from "../schemas/getDeletedProgramStudies.schema";
import { GetDeletedProgramStudiesRepository } from "../repositories/getDeletedProgramStudies.repository";

export abstract class GetDeletedProgramStudiesService {
  static execute(input: GetDeletedProgramStudiesInput) {
    return GetDeletedProgramStudiesRepository.findDeleted(input);
  }
}
