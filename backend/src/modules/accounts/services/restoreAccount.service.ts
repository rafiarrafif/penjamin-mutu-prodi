import type { RestoreAccountQuery } from "../schemas/restoreAccount.schema";
import type { RestoreAccountRepositoryPort } from "../repositories/restoreAccount.repository";

export class RestoreAccountService {
  constructor(private readonly repository: RestoreAccountRepositoryPort) {}

  execute(input: RestoreAccountQuery, actorId: string, sessionId: string) {
    return this.repository.restore(input.id, actorId, sessionId);
  }
}
