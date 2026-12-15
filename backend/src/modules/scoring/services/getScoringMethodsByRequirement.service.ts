import { GetScoringMethodsByRequirementRepository } from "../repositories/getScoringMethodsByRequirement.repository";

export abstract class GetScoringMethodsByRequirementService {
  static async execute({
    data_requirement_id,
  }: {
    data_requirement_id: string;
  }) {
    const methods =
      await GetScoringMethodsByRequirementRepository.findAll(
        data_requirement_id,
      );
    return methods.map((method) => ({
      id: method.id,
      name: method.name,
      formula: method.formula,
      has_loading_result: method.results.length > 0,
    }));
  }
}
