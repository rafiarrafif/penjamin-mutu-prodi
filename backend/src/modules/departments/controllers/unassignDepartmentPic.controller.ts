import { handleError } from "../../../helper/errorHandler";
import { successResponse } from "../../../helper/response";
import { unassignDepartmentPicSchema } from "../schemas/unassignDepartmentPic.schema";
import type { UnassignDepartmentPicService } from "../services/unassignDepartmentPic.service";

export class UnassignDepartmentPicController {
  constructor(private readonly service: UnassignDepartmentPicService) {}

  async handle({
    body,
    set,
    accountId,
    sessionId,
  }: {
    body: unknown;
    set: { status?: number | string };
    accountId: string;
    sessionId: string;
  }) {
    try {
      const parsed = unassignDepartmentPicSchema.safeParse(body);
      if (!parsed.success) return handleError(parsed.error, { set });
      const record = await this.service.execute(
        parsed.data,
        accountId,
        sessionId,
      );
      return successResponse(
        { set },
        {
          title: "Department PIC unassigned",
          description: "The PIC assignment was ended successfully.",
          data: [record],
        },
      );
    } catch (error) {
      return handleError(error, { set });
    }
  }
}
