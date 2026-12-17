import type { GetSpecificLecturerInput } from "../schemas/getSpecificLecturer.schema";
import { GetSpecificLecturerRepository } from "../repositories/getSpecificLecturer.repository";
export abstract class GetSpecificLecturerService {
  static async execute(input: GetSpecificLecturerInput) {
    const row = await GetSpecificLecturerRepository.findById(input.lecturer_id);
    if (!row)
      throw Object.assign(new Error("Lecturer not found."), {
        statusCode: 404,
      });
    return row;
  }
}
