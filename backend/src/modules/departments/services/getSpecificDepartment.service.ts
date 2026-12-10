import type { GetSpecificDepartmentRepositoryPort } from "../repositories/getSpecificDepartment.repository";
export class GetSpecificDepartmentService {
  constructor(
    private readonly repository: GetSpecificDepartmentRepositoryPort,
  ) {}
  async execute(departmentId: string, accountId: string, accountRole: string) {
    const department = await this.repository.findById(departmentId);
    if (!department)
      throw Object.assign(new Error("Department not found."), {
        statusCode: 404,
      });
    return department;
  }
}
