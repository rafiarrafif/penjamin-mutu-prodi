import { prisma } from "../../../utils/prisma";
import type { CreateSubmissionInput } from "../schemas/createSubmission.schema";

function createError(message: string, statusCode: number): Error {
  return Object.assign(new Error(message), { statusCode });
}

export abstract class CreateSubmissionRepository {
  static async create(
    input: CreateSubmissionInput,
    accountId: string,
    sessionId: string,
    storedFilename: string,
    fileType: string,
  ) {
    return prisma.$transaction(async (tx) => {
      const requirement = await tx.dataRequirement.findFirst({
        where: { id: input.data_requirement_id, deletedAt: null },
        select: { id: true, name: true, frequencyCode: true },
      });
      if (!requirement) throw createError("Data requirement not found.", 404);

      const period = await tx.period.findFirst({
        where: { id: input.period_id },
        select: { id: true, frequencyCode: true },
      });
      if (!period) throw createError("Collection period not found.", 404);
      if (period.frequencyCode !== requirement.frequencyCode)
        throw createError(
          "The period frequency does not match the requirement frequency.",
          400,
        );

      const programStudy = await tx.programStudy.findFirst({
        where: { id: input.program_study_id, deletedAt: null },
        select: { id: true },
      });
      if (!programStudy)
        throw createError("Active program study not found.", 404);

      const now = new Date();
      const submissionId = crypto.randomUUID();
      await tx.dataSubmission.create({
        data: {
          id: submissionId,
          dataRequirementId: requirement.id,
          periodId: period.id,
          programStudyId: programStudy.id,
          status: "hold",
          isPublic: input.is_public,
          proofLink: input.proof_link ?? null,
          createdAt: now,
          updatedAt: now,
        },
      });

      const entry = await tx.dataEntry.create({
        data: {
          id: crypto.randomUUID(),
          submissionId,
          fileName: input.file.name,
          fileType,
          fileSizeBytes: BigInt(input.file.size),
          storagePath: storedFilename,
          isSecret: input.is_secret,
        },
        select: {
          id: true,
          fileName: true,
          fileType: true,
          fileSizeBytes: true,
          isSecret: true,
        },
      });

      await tx.actionLog.createMany({
        data: [
          {
            id: crypto.randomUUID(),
            accountIdRelated: accountId,
            sessionIdRelated: sessionId,
            tableIdRelated: submissionId,
            tableName: "data_submissions",
            action: "create",
            description: `Created submission "${submissionId}" for data requirement "${requirement.name}".`,
            createdAt: now,
          },
          {
            id: crypto.randomUUID(),
            accountIdRelated: accountId,
            sessionIdRelated: sessionId,
            tableIdRelated: entry.id,
            tableName: "data_entries",
            action: "create",
            description: `Created entry "${entry.id}" for submission "${submissionId}".`,
            createdAt: now,
          },
        ],
      });

      return {
        id: submissionId,
        data_requirement_id: requirement.id,
        period_id: period.id,
        program_study_id: programStudy.id,
        status: "hold",
        reviewer_message: null,
        reviewed_at: null,
        created_at: now,
        updated_at: now,
        is_public: input.is_public,
        proof_link: input.proof_link ?? null,
        entry: {
          id: entry.id,
          file_name: entry.fileName,
          file_type: entry.fileType,
          file_size_bytes: Number(entry.fileSizeBytes),
          is_secret: entry.isSecret,
        },
      };
    });
  }
}
