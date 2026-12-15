import type { GetDeletedAccountsInput } from "../schemas/getDeletedAccounts.schema";
import { GetDeletedAccountsRepository } from "../repositories/getDeletedAccounts.repository";

export abstract class GetDeletedAccountsService {
  static execute(input: GetDeletedAccountsInput) {
    return GetDeletedAccountsRepository.findAll(input);
  }
}
