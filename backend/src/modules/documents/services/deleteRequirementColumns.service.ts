import { GetScoringMethodsByRequirementService } from "../../scoring/services/getScoringMethodsByRequirement.service";
import type { DeleteRequirementColumnsInput } from "../schemas/deleteRequirementColumns.schema";
import { DeleteRequirementColumnsRepository } from "../repositories/deleteRequirementColumns.repository";
export abstract class DeleteRequirementColumnsService {
  static async execute(
    input: DeleteRequirementColumnsInput,
    accountId: string,
    sessionId: string,
  ) {
    if (
      !(await DeleteRequirementColumnsRepository.findRequirement(
        input.data_requirement_id,
      ))
    )
      throw Object.assign(new Error("Data requirement not found."), {
        statusCode: 404,
      });
    const count = await DeleteRequirementColumnsRepository.count(
      input.data_requirement_id,
    );
    if (count === 0)
      throw Object.assign(new Error("Requirement has no template columns."), {
        statusCode: 404,
      });
    const methods = await GetScoringMethodsByRequirementService.execute({
      data_requirement_id: input.data_requirement_id,
    });
    if (methods.length)
      throw Object.assign(
        new Error(
          `Template columns cannot be deleted while scoring method(s) exist: ${methods.map((method) => method.name).join(", ")}.`,
        ),
        { statusCode: 409 },
      );
    await DeleteRequirementColumnsRepository.remove(
      input.data_requirement_id,
      accountId,
      sessionId,
    );
    return {
      data_requirement_id: input.data_requirement_id,
      deleted_count: count,
    };
  }
}
