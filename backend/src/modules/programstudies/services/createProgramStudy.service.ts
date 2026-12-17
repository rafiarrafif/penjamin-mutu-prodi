import slug from "slug";
import type { CreateProgramStudyInput } from "../schemas/createProgramStudy.schema";
import { CreateProgramStudyRepository } from "../repositories/createProgramStudy.repository";
import type { AppendActionLogService } from "../../logs/services/appendActionLog.service";

export abstract class CreateProgramStudyService {
  static async execute(
    input: CreateProgramStudyInput,
    accountId: string,
    sessionId: string,
    actionLogger: AppendActionLogService,
  ) {
    const normalizedSlug = slug(input.slug, { lower: true });
    const existing =
      await CreateProgramStudyRepository.findSlug(normalizedSlug);
    if (existing)
      throw Object.assign(
        new Error("A program study with this slug already exists."),
        {
          statusCode: 409,
        },
      );

    const programStudy = await CreateProgramStudyRepository.create({
      ...input,
      slug: normalizedSlug,
    });

    await actionLogger.execute({
      accountIdRelated: accountId,
      sessionIdRelated: sessionId,
      tableIdRelated: programStudy.id,
      tableName: "program_studies",
      action: "create",
      description: `Created program study "${programStudy.name}".`,
    });

    return programStudy;
  }
}
