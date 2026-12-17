import { handleError } from "../../../helper/errorHandler";
import { successResponse } from "../../../helper/response";
import {
  createMiniworldSubmissionSchema,
  listMiniworldSubmissionsSchema,
} from "../schemas/submission.schema";
import { SubmissionService } from "../services/submission.service";
export abstract class SubmissionController {
  static async create({
    body,
    set,
    accountId,
  }: {
    body: unknown;
    set: { status?: number | string };
    accountId: string;
  }) {
    try {
      const input = createMiniworldSubmissionSchema.parse(body);
      const submission = await SubmissionService.create(input, accountId);
      return successResponse(
        { set },
        {
          status: 201,
          title: "Submission created",
          description: "The Miniworld submission was created with hold status.",
          data: [submission],
        },
      );
    } catch (error) {
      return handleError(error, { set });
    }
  }
  static async list({
    body,
    set,
  }: {
    body: unknown;
    set: { status?: number | string };
  }) {
    try {
      const input = listMiniworldSubmissionsSchema.parse(body);
      const submissions = await SubmissionService.list(input);
      return successResponse(
        { set },
        {
          title: "Submissions retrieved",
          description: "Visible Miniworld submissions were retrieved.",
          data: submissions,
        },
      );
    } catch (error) {
      return handleError(error, { set });
    }
  }
}
