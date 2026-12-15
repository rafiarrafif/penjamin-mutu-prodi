import { parseTemplateCsv } from "../../../helper/parseTemplateCsv";
import type { CreateRequirementColumnsInput } from "../schemas/createRequirementColumns.schema";
import { CreateRequirementColumnsRepository } from "../repositories/createRequirementColumns.repository";

export abstract class CreateRequirementColumnsService {
  static async execute(
    input: CreateRequirementColumnsInput,
    accountId: string,
    sessionId: string,
  ) {
    const requirement =
      await CreateRequirementColumnsRepository.findRequirement(
        input.data_requirement_id,
      );
    if (!requirement)
      throw Object.assign(new Error("Data requirement not found."), {
        statusCode: 404,
      });
    const parsed = parseTemplateCsv(await input.file.text());
    if (!parsed.ok)
      throw Object.assign(new Error("Template CSV validation failed."), {
        statusCode: 400,
        issues: parsed.issues.map((message) => ({ field: "file", message })),
      });
    return CreateRequirementColumnsRepository.create(
      input.data_requirement_id,
      parsed.columns,
      accountId,
      sessionId,
    );
  }
}
