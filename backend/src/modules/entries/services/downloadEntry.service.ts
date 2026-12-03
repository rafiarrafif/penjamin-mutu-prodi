import { Buffer } from "node:buffer";
import { readStoredFile } from "../../../helper/storage";
import { GetAccountPicRequirementIdsService } from "../../departments/services/getAccountPicRequirementIds.service";
import type { DownloadEntryInput } from "../schemas/downloadEntry.schema";
import { DownloadEntryRepository } from "../repositories/downloadEntry.repository";

const PRIVILEGED_SECRET_ROLES = new Set([
  "admin",
  "director",
  "verifier",
  "verificator",
]);

export abstract class DownloadEntryService {
  static async execute(
    input: DownloadEntryInput,
    accountId: string,
    role: string,
  ) {
    const entry = await DownloadEntryRepository.findById(input.entry_id);
    if (!entry)
      throw Object.assign(new Error("Entry or its submission was not found."), {
        statusCode: 404,
      });

    if (entry.isSecret && !PRIVILEGED_SECRET_ROLES.has(role.toLowerCase())) {
      const picRequirementIds =
        await GetAccountPicRequirementIdsService.execute({
          account_id: accountId,
        });
      if (!picRequirementIds.includes(entry.submission.dataRequirementId))
        throw Object.assign(
          new Error("You cannot download this secret entry."),
          {
            statusCode: 403,
          },
        );
    }

    const storedFile = readStoredFile(entry.storagePath);
    if (!storedFile)
      throw Object.assign(new Error("The stored file was not found."), {
        statusCode: 404,
      });

    return {
      file_name: entry.fileName,
      file_type: entry.fileType,
      content_type: storedFile.type || "application/octet-stream",
      file_data_base64: Buffer.from(await storedFile.arrayBuffer()).toString(
        "base64",
      ),
    };
  }
}
