import type { GetScoringMethodListInput } from "../schemas/getScoringMethodList.schema";
import { GetScoringMethodListRepository } from "../repositories/getScoringMethodList.repository";
export abstract class GetScoringMethodListService {
  static async execute(input: GetScoringMethodListInput) {
    const rows = await GetScoringMethodListRepository.findAll(
      input.data_requirements_objective,
    );
    return rows.map((row) => ({
      id: row.id,
      data_requirements_objective: row.dataRequirementObjectiveId,
      name: row.name,
      formula: row.formula,
      success_rate: row.successRate?.toString() ?? null,
      description: row.description,
      created_at: row.createdAt,
      objective_requirement_name: row.objective.name,
    }));
  }
}
