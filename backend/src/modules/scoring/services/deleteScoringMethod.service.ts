import type { DeleteScoringMethodInput } from "../schemas/deleteScoringMethod.schema";
import { DeleteScoringMethodRepository } from "../repositories/deleteScoringMethod.repository";
import { GetAccountPicRequirementIdsService } from "../../departments/services/getAccountPicRequirementIds.service";
export abstract class DeleteScoringMethodService {
  static async execute(
    input: DeleteScoringMethodInput,
    accountId: string,
    sessionId: string,
    role: string,
  ) {
    const method = await DeleteScoringMethodRepository.findById(
      input.scoring_method_id,
    );
    if (!method)
      throw Object.assign(new Error("Scoring method not found."), {
        statusCode: 404,
      });
    if (role.toLowerCase() === "lecturer") {
      const ids = await GetAccountPicRequirementIdsService.execute({
        account_id: accountId,
      });
      if (!ids.includes(method.dataRequirementObjectiveId))
        throw Object.assign(
          new Error(
            "Lecturers may delete only scoring methods for active PIC requirements.",
          ),
          { statusCode: 403 },
        );
    }
    if (await DeleteScoringMethodRepository.hasLoading(input.scoring_method_id))
      throw Object.assign(
        new Error("A loading scoring result cannot be deleted."),
        { statusCode: 409 },
      );
    await DeleteScoringMethodRepository.softDelete(
      input.scoring_method_id,
      accountId,
      sessionId,
    );
    return { id: input.scoring_method_id };
  }
}
