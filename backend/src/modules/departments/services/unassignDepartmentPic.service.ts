import type { UnassignDepartmentPicInput } from "../schemas/unassignDepartmentPic.schema";
import type { UnassignDepartmentPicRepositoryPort } from "../repositories/unassignDepartmentPic.repository";
import type { AppendActionLogService } from "../../logs/services/appendActionLog.service";

export class UnassignDepartmentPicService {
  constructor(
    private readonly repository: UnassignDepartmentPicRepositoryPort,
    private readonly actionLogger: AppendActionLogService,
  ) {}

  async execute(
    input: UnassignDepartmentPicInput,
    accountId: string,
    sessionId: string,
  ) {
    const active = await this.repository.findActive(
      input.department_id,
      input.data_requirement_id,
    );
    if (!active)
      throw Object.assign(new Error("Active PIC assignment not found."), {
        statusCode: 404,
      });

    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    const requestedEndDate = input.end_date
      ? new Date(`${input.end_date}T00:00:00.000Z`)
      : null;
    const endDate =
      requestedEndDate ?? (active.startDate > today ? active.startDate : today);
    if (endDate < active.startDate)
      throw Object.assign(
        new Error(
          "end_date must not be earlier than the PIC assignment start_date.",
        ),
        { statusCode: 400 },
      );

    const record = await this.repository.end(active.id, endDate);
    await this.actionLogger.execute({
      accountIdRelated: accountId,
      sessionIdRelated: sessionId,
      tableIdRelated: `${input.department_id}:${input.data_requirement_id}`,
      tableName: "department_pics",
      action: "update",
      description: `Ended PIC assignment from department "${input.department_id}" to data requirement "${input.data_requirement_id}".`,
    });
    return record;
  }
}
