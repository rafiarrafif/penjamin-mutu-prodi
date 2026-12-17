import type { PurgeProgramStudyInput } from "../schemas/purgeProgramStudy.schema";
import { PurgeProgramStudyRepository } from "../repositories/purgeProgramStudy.repository";
import type { AppendActionLogService } from "../../logs/services/appendActionLog.service";

export abstract class PurgeProgramStudyService {
  static async execute(
    input: PurgeProgramStudyInput,
    accountId: string,
    sessionId: string,
    actionLogger: AppendActionLogService,
  ) {
    const existing = await PurgeProgramStudyRepository.findPurgeable(
      input.program_study_id,
    );
    if (!existing)
      throw Object.assign(
        new Error("Program study not found or must be soft-deleted first."),
        { statusCode: 404 },
      );

    const submissionCount = await PurgeProgramStudyRepository.countSubmissions(
      input.program_study_id,
    );
    if (submissionCount > 0)
      throw Object.assign(
        new Error("Program study cannot be purged because it has submissions."),
        { statusCode: 409 },
      );

    await actionLogger.execute({
      accountIdRelated: accountId,
      sessionIdRelated: sessionId,
      tableIdRelated: existing.id,
      tableName: "program_studies",
      action: "purge",
      description: `Permanently purged program study "${existing.name}".`,
    });

    await PurgeProgramStudyRepository.purge(input.program_study_id);
    return { id: existing.id, name: existing.name };
  }
}
