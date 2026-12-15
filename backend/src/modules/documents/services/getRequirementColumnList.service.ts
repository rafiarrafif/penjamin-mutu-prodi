import { GetRequirementColumnListRepository } from "../repositories/getRequirementColumnList.repository";
import { GetRequirementColumnsService } from "./getRequirementColumns.service";

export abstract class GetRequirementColumnListService {
  static async execute(data_requirement_id: string) {
    const requirement =
      await GetRequirementColumnListRepository.findRequirement(
        data_requirement_id,
      );
    if (!requirement)
      throw Object.assign(new Error("Data requirement not found."), {
        statusCode: 404,
      });
    return GetRequirementColumnsService.execute({ data_requirement_id });
  }
}
