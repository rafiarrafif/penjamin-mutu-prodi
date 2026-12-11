import type { GetAllDepartmentsRepositoryPort } from "../repositories/getAllDepartments.repository";
export class GetAllDepartmentsService {
  constructor(private readonly repository: GetAllDepartmentsRepositoryPort) {}
  execute() {
    return this.repository.findAll();
  }
}
