import { deleteStoredFile, writeStoredFile } from "../../../helper/storage";
import { GetAccountPicRequirementIdsService } from "../../departments/services/getAccountPicRequirementIds.service";
import type { CreateSubmissionInput } from "../schemas/createSubmission.schema";
import { CreateSubmissionRepository } from "../repositories/createSubmission.repository";
import { GetRequirementColumnsService } from "../../documents/services/getRequirementColumns.service";
import { parseSubmissionCsv } from "../../../helper/parseSubmissionCsv";

const ALLOWED_EXTENSIONS = new Set([
  "png",
  "jpg",
  "jpeg",
  "pdf",
  "doc",
  "docx",
  "xls",
  "xlsx",
  "csv",
  "ppt",
  "pptx",
  "odt",
  "ods",
  "odp",
  "txt",
]);

const REJECTED_EXTENSIONS = new Set([
  "exe",
  "msi",
  "bat",
  "cmd",
  "sh",
  "ps1",
  "js",
  "jar",
  "apk",
  "dll",
  "com",
  "scr",
]);

function createError(message: string, statusCode: number): Error {
  return Object.assign(new Error(message), { statusCode });
}

export abstract class CreateSubmissionService {
  static async execute(
    input: CreateSubmissionInput,
    accountId: string,
    accountRole: string,
    sessionId: string,
  ) {
    if (input.file.size > 10 * 1024 * 1024)
      throw createError("Files must not exceed 10 MB.", 400);
    if (input.file.name.length > 255)
      throw createError("The original filename is too long.", 400);

    const fileType = input.file.name.split(".").pop()?.toLowerCase() ?? "";
    if (
      REJECTED_EXTENSIONS.has(fileType) ||
      !ALLOWED_EXTENSIONS.has(fileType)
    ) {
      throw createError("The uploaded file extension is not allowed.", 400);
    }

    const normalizedRole = accountRole.toLowerCase();
    if (["admin", "director"].includes(normalizedRole)) {
      // Administrators and directors may submit for any active requirement.
    } else if (normalizedRole === "lecturer") {
      const requirementIds = await GetAccountPicRequirementIdsService.execute({
        account_id: accountId,
      });
      if (!requirementIds.includes(input.data_requirement_id))
        throw createError(
          "An active PIC department membership is required for this requirement.",
          403,
        );
    } else {
      throw createError("You cannot create submissions.", 403);
    }

    const columns = await GetRequirementColumnsService.execute({
      data_requirement_id: input.data_requirement_id,
    });
    if (columns.length > 0) {
      if (!input.file.name.toLowerCase().endsWith(".csv"))
        throw createError(
          "The uploaded file must be a CSV for this requirement.",
          400,
        );

      const parsed = parseSubmissionCsv(await input.file.text(), columns);
      if (!parsed.ok) {
        throw Object.assign(new Error("Submission CSV validation failed."), {
          statusCode: 400,
          issues: parsed.issues.map((message) => ({
            field: "file",
            message,
          })),
        });
      }
    }

    const storedFilename = await writeStoredFile(input.file);
    try {
      return await CreateSubmissionRepository.create(
        input,
        accountId,
        sessionId,
        storedFilename,
        fileType,
      );
    } catch (error) {
      await deleteStoredFile(storedFilename);
      throw error;
    }
  }
}
