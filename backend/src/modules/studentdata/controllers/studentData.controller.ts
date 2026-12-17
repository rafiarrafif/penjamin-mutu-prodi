import { z } from "zod";
import { handleError } from "../../../helper/errorHandler";
import { successResponse } from "../../../helper/response";
import { StudentDataService } from "../services/studentData.service";
const envelope = z
  .object({ operationType: z.enum(["READ", "CREATE", "UPDATE", "DELETE"]) })
  .passthrough();
export abstract class StudentDataController {
  static async cohorts({
    body,
    set,
  }: {
    body: unknown;
    set: { status?: number | string };
  }) {
    try {
      const input = envelope.parse(body) as Record<string, unknown>;
      if (input.operationType === "READ")
        return successResponse(
          { set },
          {
            title: "Cohorts retrieved",
            description: "Active cohort records were retrieved.",
            data: await StudentDataService.listCohorts(input),
          },
        );
      if (input.operationType === "CREATE")
        return successResponse(
          { set },
          {
            status: 201,
            title: "Cohort created",
            description: "The cohort record was created.",
            data: [await StudentDataService.createCohort(input)],
          },
        );
      throw Object.assign(new Error("Unsupported cohort operation."), {
        statusCode: 400,
      });
    } catch (error) {
      return handleError(error, { set });
    }
  }
  static async outcomes({
    body,
    set,
  }: {
    body: unknown;
    set: { status?: number | string };
  }) {
    try {
      const input = envelope.parse(body) as Record<string, unknown>;
      if (input.operationType === "READ")
        return successResponse(
          { set },
          {
            title: "Student outcomes retrieved",
            description: "Active student outcome records were retrieved.",
            data: await StudentDataService.listOutcomes(input),
          },
        );
      if (input.operationType === "CREATE")
        return successResponse(
          { set },
          {
            status: 201,
            title: "Student outcome created",
            description: "The student outcome record was created.",
            data: [await StudentDataService.createOutcome(input)],
          },
        );
      throw Object.assign(new Error("Unsupported outcome operation."), {
        statusCode: 400,
      });
    } catch (error) {
      return handleError(error, { set });
    }
  }
}
