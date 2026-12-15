import type { DeleteProgramStudyInput } from "../schemas/deleteProgramStudy.schema";
import { DeleteProgramStudyRepository } from "../repositories/deleteProgramStudy.repository";
import type { AppendActionLogService } from "../../logs/services/appendActionLog.service";

export abstract class DeleteProgramStudyService {
  static async execute(
    input: DeleteProgramStudyInput,
    accountId: string,
    sessionId: string,
    actionLogger: AppendActionLogService,
  ) {
    const existing = await DeleteProgramStudyRepository.findDeletable(
      input.program_study_id,
    );
    if (!existing)
      throw Object.assign(
        new Error("Program study not found or already deleted."),
        {
          statusCode: 404,
        },
      );

    const submissionCount = await DeleteProgramStudyRepository.countSubmissions(
      input.program_study_id,
    );
    if (submissionCount > 0)
      throw Object.assign(
        new Error(
          "Program study cannot be deleted because it has submissions.",
        ),
        { statusCode: 409 },
      );

    const programStudy = await DeleteProgramStudyRepository.softDelete(
      input.program_study_id,
    );

    await actionLogger.execute({
      accountIdRelated: accountId,
      sessionIdRelated: sessionId,
      tableIdRelated: programStudy.id,
      tableName: "program_studies",
      action: "delete",
      description: `Soft deleted program study "${programStudy.name}".`,
    });

    return programStudy;
  }
}
