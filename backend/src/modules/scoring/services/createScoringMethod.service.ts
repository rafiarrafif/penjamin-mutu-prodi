import { CreateScoringMethodRepository } from "../repositories/createScoringMethod.repository";
import { GetAccountPicRequirementIdsService } from "../../departments/services/getAccountPicRequirementIds.service";
import { GetRequirementColumnsService } from "../../documents/services/getRequirementColumns.service";
import { validateScoringFormula } from "../../../helper/validateScoringFormula";
import type { CreateScoringMethodInput } from "../schemas/createScoringMethod.schema";
export abstract class CreateScoringMethodService {
  static async execute(
    input: CreateScoringMethodInput,
    accountId: string,
    sessionId: string,
    role: string,
  ) {
    const req = await CreateScoringMethodRepository.findRequirement(
      input.data_requirements_objective,
    );
    if (!req)
      throw Object.assign(new Error("Data requirement not found."), {
        statusCode: 404,
      });
    if (role.toLowerCase() === "lecturer") {
      const ids = await GetAccountPicRequirementIdsService.execute({
        account_id: accountId,
      });
      if (!ids.includes(input.data_requirements_objective))
        throw Object.assign(
          new Error(
            "Lecturers may create scoring methods only for active PIC requirements.",
          ),
          { statusCode: 403 },
        );
    }
    const columns = await GetRequirementColumnsService.execute({
      data_requirement_id: input.data_requirements_objective,
    });
    if (!columns.length)
      throw Object.assign(
        new Error("Requirement template columns must be created first."),
        { statusCode: 409 },
      );
    const validation = validateScoringFormula(
      input.formula,
      columns.map((c) => c.column_name),
    );
    if (!validation.ok)
      throw Object.assign(new Error("Formula validation failed."), {
        statusCode: 400,
        issues: validation.issues.map((message) => ({
          field: "formula",
          message,
        })),
      });
    const method = await CreateScoringMethodRepository.create(
      {
        dataRequirementObjectiveId: input.data_requirements_objective,
        name: input.name,
        formula: input.formula.trim(),
        successRate: input.success_rate ?? null,
        description: input.description ?? null,
      },
      accountId,
      sessionId,
      validation.variables,
    );
    return { ...method, variables: validation.variables };
  }
}
