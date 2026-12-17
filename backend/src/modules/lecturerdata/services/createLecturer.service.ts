import type { CreateLecturerInput } from "../schemas/createLecturer.schema";
import { CreateLecturerRepository } from "../repositories/createLecturer.repository";
export abstract class CreateLecturerService {
  static execute(input: CreateLecturerInput) {
    return CreateLecturerRepository.create(input);
  }
}
