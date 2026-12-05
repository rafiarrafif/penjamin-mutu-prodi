import type { EditScoringMethodInput } from "../schemas/editScoringMethod.schema";
import { EditScoringMethodRepository } from "../repositories/editScoringMethod.repository";
import { GetAccountPicRequirementIdsService } from "../../departments/services/getAccountPicRequirementIds.service";
import { GetRequirementColumnsService } from "../../documents/services/getRequirementColumns.service";
import { validateScoringFormula } from "../../../helper/validateScoringFormula";
export abstract class EditScoringMethodService {
  static async execute(
    input: EditScoringMethodInput,
    accountId: string,
    sessionId: string,
    role: string,
  ) {
    const method = await EditScoringMethodRepository.findById(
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
            "Lecturers may edit only scoring methods for active PIC requirements.",
          ),
          { statusCode: 403 },
        );
    }
    if (await EditScoringMethodRepository.hasLoading(input.scoring_method_id))
      throw Object.assign(
        new Error("A loading scoring result cannot be modified."),
        { statusCode: 409 },
      );
    let variables: string[] = [];
    if (input.formula !== undefined) {
      const columns = await GetRequirementColumnsService.execute({
        data_requirement_id: method.dataRequirementObjectiveId,
      });
      if (!columns.length)
        throw Object.assign(
          new Error("The requirement no longer has template columns."),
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
      variables = validation.variables;
    } else {
      try {
        variables = (
          await import("../../../helper/extractorVariableFormula")
        ).extractVariables(method.formula);
      } catch {}
    }
    const data: {
      name?: string;
      formula?: string;
      successRate?: number | null;
      description?: string | null;
    } = {};
    if (input.name !== undefined) data.name = input.name;
    if (input.formula !== undefined) data.formula = input.formula.trim();
    if (input.success_rate !== undefined) data.successRate = input.success_rate;
    if (input.description !== undefined) data.description = input.description;
    const updated = await EditScoringMethodRepository.update(
      input.scoring_method_id,
      data,
      accountId,
      sessionId,
    );
    return { ...updated, variables };
  }
}
