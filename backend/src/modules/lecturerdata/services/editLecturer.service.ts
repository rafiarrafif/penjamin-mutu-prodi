import type { EditLecturerInput } from "../schemas/editLecturer.schema";
import { EditLecturerRepository } from "../repositories/editLecturer.repository";
export abstract class EditLecturerService {
  static execute(input: EditLecturerInput) {
    return EditLecturerRepository.update(input);
  }
}
