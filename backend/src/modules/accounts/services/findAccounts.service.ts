import type { FindAccountsInput } from "../schemas/findAccounts.schema";
import { FindAccountsRepository } from "../repositories/findAccounts.repository";

export abstract class FindAccountsService {
  static execute(input: FindAccountsInput) {
    return FindAccountsRepository.find({
      search: input.search,
      page: Number(input.page),
      limit: input.limit,
    });
  }
}
