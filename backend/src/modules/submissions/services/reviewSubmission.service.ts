import type { ReviewSubmissionInput } from "../schemas/reviewSubmission.schema";
import { ReviewSubmissionRepository } from "../repositories/reviewSubmission.repository";

export abstract class ReviewSubmissionService {
  static execute(
    input: ReviewSubmissionInput,
    reviewerId: string,
    sessionId: string,
  ) {
    return ReviewSubmissionRepository.review(input, reviewerId, sessionId);
  }
}
