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
        where: { id: input.period_id, deletedAt: null },
        select: { id: true, frequencyCode: true },
      });
      if (!period) throw createError("Collection period not found.", 404);
      if (period.frequencyCode !== requirement.frequencyCode)
        throw createError(
          "The period frequency does not match the requirement frequency.",
          400,
        );

      const latestSubmission = await tx.dataSubmission.findFirst({
        where: {
          dataRequirementId: requirement.id,
          periodId: period.id,
          deletedAt: null,
        },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        select: { accountIdSubmitter: true },
      });
      if (
        latestSubmission &&
        latestSubmission.accountIdSubmitter !== accountId
      ) {
        throw createError(
          "Only the original submitter may upload a new version.",
          403,
        );
      }

      const now = new Date();
      const submissionId = crypto.randomUUID();
      await tx.dataSubmission.create({
        data: {
          id: submissionId,
          dataRequirementId: requirement.id,
          periodId: period.id,
          accountIdSubmitter: accountId,
          status: "hold",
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
          createdAt: now,
          updatedAt: now,
        },
        select: {
          id: true,
          fileName: true,
          fileType: true,
          fileSizeBytes: true,
          isSecret: true,
          createdAt: true,
          updatedAt: true,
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
        account_id_submitter: accountId,
        account_id_reviewer: null,
        status: "hold",
        reviewer_message: null,
        reviewed_at: null,
        created_at: now,
        updated_at: now,
        entry: {
          id: entry.id,
          file_name: entry.fileName,
          file_type: entry.fileType,
          file_size_bytes: Number(entry.fileSizeBytes),
          is_secret: entry.isSecret,
          created_at: entry.createdAt,
          updated_at: entry.updatedAt,
        },
      };
    });
  }
}
