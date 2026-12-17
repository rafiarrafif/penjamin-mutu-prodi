import type { DeleteLecturerInput } from "../schemas/deleteLecturer.schema";
import { DeleteLecturerRepository } from "../repositories/deleteLecturer.repository";
export abstract class DeleteLecturerService {
  static execute(input: DeleteLecturerInput) {
    return DeleteLecturerRepository.softDelete(input.lecturer_id);
  }
}
