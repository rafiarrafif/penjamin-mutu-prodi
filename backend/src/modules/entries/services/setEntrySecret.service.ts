import type { SetEntrySecretInput } from "../schemas/setEntrySecret.schema";
import { SetEntrySecretRepository } from "../repositories/setEntrySecret.repository";

export abstract class SetEntrySecretService {
  static execute(
    input: SetEntrySecretInput,
    accountId: string,
    sessionId: string,
  ) {
    return SetEntrySecretRepository.update(
      input.entry_id,
      input.is_secret,
      accountId,
      sessionId,
    );
  }
}
