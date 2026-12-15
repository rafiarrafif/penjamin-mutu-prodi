import { GetScoringMethodDetailRepository } from "../repositories/getScoringMethodDetail.repository";
import type { GetScoringMethodDetailInput } from "../schemas/getScoringMethodDetail.schema";
import { GetRequirementColumnsService } from "../../documents/services/getRequirementColumns.service";
import { extractVariables } from "../../../helper/extractorVariableFormula";
export abstract class GetScoringMethodDetailService {
  static async execute(input: GetScoringMethodDetailInput) {
    const method = await GetScoringMethodDetailRepository.findById(
      input.scoring_method_id,
    );
    if (!method)
      throw Object.assign(new Error("Scoring method not found."), {
        statusCode: 404,
      });
    let variables: string[] = [];
    try {
      variables = extractVariables(method.formula);
    } catch {}
    const columns = await GetRequirementColumnsService.execute({
      data_requirement_id: method.dataRequirementObjectiveId,
    });
    return {
      method: {
        id: method.id,
        name: method.name,
        formula: method.formula,
        success_rate: method.successRate?.toString() ?? null,
        description: method.description,
        created_at: method.createdAt,
        updated_at: method.updatedAt,
      },
      objective: { id: method.objective.id, name: method.objective.name },
      variables,
      columns,
    };
  }
}
