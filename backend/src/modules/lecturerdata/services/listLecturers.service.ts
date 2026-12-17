import type { ListLecturersInput } from "../schemas/listLecturers.schema";
import { ListLecturersRepository } from "../repositories/listLecturers.repository";
export abstract class ListLecturersService {
  static execute(input: ListLecturersInput) {
    return ListLecturersRepository.findAll(input);
  }
}
