import { parseTemplateCsv } from "../../../helper/parseTemplateCsv";
import { extractVariables } from "../../../helper/extractorVariableFormula";
import { GetScoringMethodsByRequirementService } from "../../scoring/services/getScoringMethodsByRequirement.service";
import type { EditRequirementColumnsInput } from "../schemas/editRequirementColumns.schema";
import { EditRequirementColumnsRepository } from "../repositories/editRequirementColumns.repository";

export abstract class EditRequirementColumnsService {
  static async execute(
    input: EditRequirementColumnsInput,
    accountId: string,
    sessionId: string,
  ) {
    const requirement = await EditRequirementColumnsRepository.findRequirement(
      input.data_requirement_id,
    );
    if (!requirement)
      throw Object.assign(new Error("Data requirement not found."), {
        statusCode: 404,
      });
    if (
      (await EditRequirementColumnsRepository.count(
        input.data_requirement_id,
      )) === 0
    )
      throw Object.assign(
        new Error("Requirement has no template columns. Use the create route."),
        { statusCode: 409 },
      );

    const parsed = parseTemplateCsv(await input.file.text());
    if (!parsed.ok)
      throw Object.assign(new Error("Template CSV validation failed."), {
        statusCode: 400,
        issues: parsed.issues.map((message) => ({ field: "file", message })),
      });

    const methods = await GetScoringMethodsByRequirementService.execute({
      data_requirement_id: input.data_requirement_id,
    });
    if (methods.some((method) => method.has_loading_result))
      throw Object.assign(
        new Error(
          "Cannot replace the template while a scoring job is loading.",
        ),
        { statusCode: 409 },
      );

    const names = new Set(parsed.columns.map((column) => column.column_name));
    const offendingNames = new Set<string>();
    const offendingMethods: string[] = [];
    for (const method of methods) {
      try {
        for (const variable of extractVariables(method.formula))
          if (!names.has(variable)) offendingNames.add(variable);
        if (
          [...extractVariables(method.formula)].some(
            (variable) => !names.has(variable),
          )
        )
          offendingMethods.push(method.name);
      } catch {
        /* formula is already stored or malformed; ignore extraction failure */
      }
    }
    if (offendingMethods.length)
      throw Object.assign(
        new Error(
          `Scoring method(s) [${offendingMethods.join(", ")}] reference missing column(s): ${[...offendingNames].join(", ")}.`,
        ),
        { statusCode: 409 },
      );

    return EditRequirementColumnsRepository.replace(
      input.data_requirement_id,
      parsed.columns,
      accountId,
      sessionId,
    );
  }
}
