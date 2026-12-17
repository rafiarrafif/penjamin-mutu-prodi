import { GetSpecificRequirementRepository } from "../repositories/getSpecificRequirement.repository";
import type { GetSpecificRequirementInput } from "../schemas/getSpecificRequirement.schema";

export abstract class GetSpecificRequirementService {
  static async execute(input: GetSpecificRequirementInput) {
    const requirement = await GetSpecificRequirementRepository.findByCode(
      input.requirement_code,
    );
    if (!requirement)
      throw Object.assign(new Error("Miniworld requirement not found."), {
        statusCode: 404,
      });
    return requirement;
  }
}
