import slug from "slug";
import type { EditProgramStudyInput } from "../schemas/editProgramStudy.schema";
import { EditProgramStudyRepository } from "../repositories/editProgramStudy.repository";
import type { AppendActionLogService } from "../../logs/services/appendActionLog.service";

export abstract class EditProgramStudyService {
  static async execute(
    input: EditProgramStudyInput,
    accountId: string,
    sessionId: string,
    actionLogger: AppendActionLogService,
  ) {
    const existing = await EditProgramStudyRepository.findEditable(
      input.program_study_id,
    );
    if (!existing)
      throw Object.assign(new Error("Program study not found."), {
        statusCode: 404,
      });

    const data: {
      name?: string;
      slug?: string;
      sortname?: string | null;
      level?: string;
    } = {};

    if (input.name !== undefined) data.name = input.name;
    if (input.sortname !== undefined) data.sortname = input.sortname;
    if (input.level !== undefined) data.level = input.level;

    if (input.slug !== undefined) {
      const normalizedSlug = slug(input.slug, { lower: true });
      const duplicate = await EditProgramStudyRepository.findSlugExceptId(
        normalizedSlug,
        input.program_study_id,
      );
      if (duplicate)
        throw Object.assign(
          new Error("A program study with this slug already exists."),
          {
            statusCode: 409,
          },
        );
      data.slug = normalizedSlug;
    }

    const programStudy = await EditProgramStudyRepository.updateById(
      input.program_study_id,
      data,
    );

    await actionLogger.execute({
      accountIdRelated: accountId,
      sessionIdRelated: sessionId,
      tableIdRelated: programStudy.id,
      tableName: "program_studies",
      action: "update",
      description: `Updated program study "${programStudy.name}".`,
    });

    return programStudy;
  }
}
