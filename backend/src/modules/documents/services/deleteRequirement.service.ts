import type { DeleteRequirementInput } from "../schemas/deleteRequirement.schema";
import type { DeleteRequirementRepository } from "../repositories/deleteRequirement.repository";
import { GetScoringMethodsByRequirementService } from "../../scoring/services/getScoringMethodsByRequirement.service";

export class DeleteRequirementService {
  constructor(private readonly repository: DeleteRequirementRepository) {}
  async execute(
    input: DeleteRequirementInput,
    accountId: string,
    sessionId: string,
  ) {
    const existing = await this.repository.findDeletable(input.requirement_id);
    if (!existing)
      throw Object.assign(new Error("Data requirement not found."), {
        statusCode: 404,
      });
    const methods = await GetScoringMethodsByRequirementService.execute({
      data_requirement_id: input.requirement_id,
    });
    if (methods.length)
      throw Object.assign(
        new Error(
          `Delete the scoring method(s) first: ${methods
            .map((method) => method.name)
            .join(", ")}.`,
        ),
        { statusCode: 409 },
      );
    await this.repository.softDeleteWithPics(
      input.requirement_id,
      accountId,
      sessionId,
    );
    return { id: existing.id };
  }
}
