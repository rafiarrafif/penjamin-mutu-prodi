import { GetAccountPicRequirementIdsRepository } from "../repositories/getAccountPicRequirementIds.repository";

export abstract class GetAccountPicRequirementIdsService {
  static execute({ account_id }: { account_id: string }): Promise<string[]> {
    return GetAccountPicRequirementIdsRepository.findAll(account_id);
  }
}
