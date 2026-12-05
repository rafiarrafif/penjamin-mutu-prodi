import type { GetSpecificRequirementInput } from "../schemas/getSpecificRequirement.schema";
import type { GetSpecificRequirementRepository } from "../repositories/getSpecificRequirement.repository";
import { GetRequirementColumnsService } from "./getRequirementColumns.service";

export class GetSpecificRequirementService {
  constructor(private readonly repository: GetSpecificRequirementRepository) {}

  async execute(input: GetSpecificRequirementInput) {
    const requirement = await this.repository.findById(input.requirement_id);
    if (!requirement)
      throw Object.assign(new Error("Data requirement not found."), {
        statusCode: 404,
      });

    const departments = requirement.departmentPics.map(
      (pic: {
        department: {
          id: string;
          name: string;
          members: unknown[];
        };
      }) => ({
        id: pic.department.id,
        name: pic.department.name,
        active_member_count: pic.department.members.length,
      }),
    );

    const columns = await GetRequirementColumnsService.execute({
      data_requirement_id: input.requirement_id,
    });
    const { departmentPics: _pics, ...rest } = requirement;
    return { ...rest, departments, columns };
  }
}
