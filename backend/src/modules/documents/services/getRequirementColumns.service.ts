import { GetRequirementColumnsRepository } from "../repositories/getRequirementColumns.repository";

export abstract class GetRequirementColumnsService {
  static async execute({
    data_requirement_id,
  }: {
    data_requirement_id: string;
  }) {
    const columns =
      await GetRequirementColumnsRepository.findAll(data_requirement_id);
    return columns.map((column) => ({
      column_no: column.columnNo,
      column_name: column.columnName,
      column_type: column.columnType as "boolean" | "string" | "number",
      description: column.description,
    }));
  }
}
