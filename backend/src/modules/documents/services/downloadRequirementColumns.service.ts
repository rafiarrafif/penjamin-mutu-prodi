import { Buffer } from "node:buffer";
import Papa from "papaparse";
import { DownloadRequirementColumnsRepository } from "../repositories/downloadRequirementColumns.repository";
import type { DownloadRequirementColumnsInput } from "../schemas/downloadRequirementColumns.schema";

export abstract class DownloadRequirementColumnsService {
  static async execute(input: DownloadRequirementColumnsInput) {
    const requirement =
      await DownloadRequirementColumnsRepository.findActiveRequirement(
        input.data_requirement_id,
      );
    if (!requirement)
      throw Object.assign(new Error("Data requirement not found."), {
        statusCode: 404,
      });

    const columns = await DownloadRequirementColumnsRepository.findColumns(
      input.data_requirement_id,
    );
    const csv = Papa.unparse([columns.map((column) => column.columnName)], {
      delimiter: ",",
      newline: "\r\n",
    });
    const safeTitle = requirement.name
      .replace(/[<>:"/\\|?*\u0000-\u001f]/g, "_")
      .trim()
      .replace(/[. ]+$/g, "");

    return {
      file_name: `${safeTitle || "requirement"}-template.csv`,
      content_type: "text/csv; charset=utf-8",
      file_data_base64: Buffer.from(csv, "utf8").toString("base64"),
    };
  }
}
