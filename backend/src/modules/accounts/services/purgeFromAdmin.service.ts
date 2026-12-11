import type { PurgeFromAdminInput } from "../schemas/purgeFromAdmin.schema";
import type { PurgeFromAdminRepositoryPort } from "../repositories/purgeFromAdmin.repository";

export class PurgeFromAdminService {
  constructor(private readonly repository: PurgeFromAdminRepositoryPort) {}

  async execute(
    input: PurgeFromAdminInput,
    actorId: string,
    sessionId: string,
  ) {
    if (input.account_id === actorId)
      throw Object.assign(new Error("You cannot purge your own account."), {
        statusCode: 403,
      });

    return this.repository.purge(input.account_id, actorId, sessionId);
  }
}
