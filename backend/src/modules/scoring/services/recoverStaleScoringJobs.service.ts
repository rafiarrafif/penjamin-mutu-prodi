import { RecoverStaleScoringJobsRepository } from "../repositories/recoverStaleScoringJobs.repository";
export abstract class RecoverStaleScoringJobsService {
  static async execute(): Promise<number> {
    return (await RecoverStaleScoringJobsRepository.recover()).count;
  }
}
