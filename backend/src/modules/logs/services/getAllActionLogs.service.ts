import type { GetAllActionLogsInput } from "../schemas/getAllActionLogs.schema";
import { GetAllActionLogsRepository } from "../repositories/getAllActionLogs.repository";

export abstract class GetAllActionLogsService {
  static execute(input: GetAllActionLogsInput) {
    return GetAllActionLogsRepository.findAll(input);
  }
}
