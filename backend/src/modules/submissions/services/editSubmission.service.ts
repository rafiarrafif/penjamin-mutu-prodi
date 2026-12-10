import { deleteStoredFile, writeStoredFile } from "../../../helper/storage";
import { parseSubmissionCsv } from "../../../helper/parseSubmissionCsv";
import { GetAccountPicRequirementIdsService } from "../../departments/services/getAccountPicRequirementIds.service";
import { GetRequirementColumnsService } from "../../documents/services/getRequirementColumns.service";
import type { EditSubmissionInput } from "../schemas/editSubmission.schema";
import { EditSubmissionRepository } from "../repositories/editSubmission.repository";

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

export abstract class EditSubmissionService {
  static async execute(
    input: EditSubmissionInput,
    accountId: string,
    accountRole: string,
    sessionId: string,
  ) {
    const role = accountRole.toLowerCase();
    if (!["lecturer", "admin", "director"].includes(role))
      throw Object.assign(new Error("You cannot edit submissions."), {
        statusCode: 403,
      });

    const submission = await EditSubmissionRepository.findById(
      input.submission_id,
    );
    if (!submission)
      throw Object.assign(new Error("Submission not found."), {
        statusCode: 404,
      });
    if (submission.status !== "hold")
      throw Object.assign(new Error("Only hold submissions can be edited."), {
        statusCode: 409,
      });

    if (role === "lecturer") {
      const creator = await EditSubmissionRepository.findCreatorId(
        input.submission_id,
      );
      if (!creator || creator.accountIdRelated !== accountId)
        throw Object.assign(
          new Error("Lecturers may edit only their own submissions."),
          { statusCode: 403 },
        );

      const requirementIds = await GetAccountPicRequirementIdsService.execute({
        account_id: accountId,
      });
      if (!requirementIds.includes(submission.dataRequirementId))
        throw Object.assign(
          new Error(
            "Lecturers may edit only submissions for active PIC requirements.",
          ),
          { statusCode: 403 },
        );
    }

    let storedFilename: string | undefined;
    if (input.file) {
      if (input.file.size > 10 * 1024 * 1024)
        throw Object.assign(new Error("Files must not exceed 10 MB."), {
          statusCode: 400,
        });
      const fileType = input.file.name.split(".").pop()?.toLowerCase() ?? "";
      if (
        REJECTED_EXTENSIONS.has(fileType) ||
        !ALLOWED_EXTENSIONS.has(fileType)
      )
        throw Object.assign(
          new Error("The uploaded file extension is not allowed."),
          { statusCode: 400 },
        );

      const columns = await GetRequirementColumnsService.execute({
        data_requirement_id: submission.dataRequirementId,
      });
      if (columns.length) {
        if (!input.file.name.toLowerCase().endsWith(".csv"))
          throw Object.assign(
            new Error("The uploaded file must be a CSV for this requirement."),
            { statusCode: 400 },
          );
        const parsed = parseSubmissionCsv(await input.file.text(), columns);
        if (!parsed.ok)
          throw Object.assign(new Error("Submission CSV validation failed."), {
            statusCode: 400,
            issues: parsed.issues.map((message) => ({
              field: "file",
              message,
            })),
          });
      }
      storedFilename = await writeStoredFile(input.file);
    }

    try {
      const updated = await EditSubmissionRepository.update(
        input.submission_id,
        accountId,
        sessionId,
        {
          isSecret: input.is_secret,
          isPublic: input.is_public,
          proofLink: input.proof_link,
          ...(storedFilename && input.file
            ? {
                fileName: input.file.name,
                fileType: input.file.name.split(".").pop()?.toLowerCase() ?? "",
                fileSizeBytes: input.file.size,
                storagePath: storedFilename,
              }
            : {}),
        },
      );

      if (storedFilename && submission.dataEntry?.storagePath)
        await deleteStoredFile(submission.dataEntry.storagePath);

      return updated;
    } catch (error) {
      if (storedFilename) await deleteStoredFile(storedFilename);
      throw error;
    }
  }
}
