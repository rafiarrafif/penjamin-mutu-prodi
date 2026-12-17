import type { OpenAPIV3 } from "openapi-types";
import {
  openApiErrorEnvelope,
  openApiJsonResponse,
  openApiSuccessEnvelope,
} from "../../../helper/openApiResponse";
export const listLecturersDocumentation: OpenAPIV3.OperationObject = {
  summary: "List lecturer profiles",
  description:
    "Returns active lecturer rows filtered by program study, period, employment status, degree, or position.",
  tags: ["Miniworld - Lecturers"],
  security: [{ bearerAuth: [] }],
  requestBody: {
    required: true,
    content: {
      "application/json": {
        schema: {
          type: "object",
          required: ["operationType"],
          properties: {
            operationType: { type: "string", enum: ["READ"] },
            program_study_id: { type: "string", format: "uuid" },
            period_id: { type: "string", format: "uuid" },
            employment_status: { type: "string", maxLength: 32 },
            highest_degree: { type: "string", maxLength: 32 },
            functional_position: { type: "string", maxLength: 64 },
          },
        },
      },
    },
  },
  responses: {
    200: openApiJsonResponse(
      openApiSuccessEnvelope(200, "Active lecturer profile rows.", {
        type: "object",
        additionalProperties: true,
      }),
      "Lecturer records retrieved.",
    ),
    400: openApiJsonResponse(
      openApiErrorEnvelope,
      "Invalid filter or operationType.",
    ),
    401: openApiJsonResponse(openApiErrorEnvelope, "Authentication required."),
    403: openApiJsonResponse(openApiErrorEnvelope, "Insufficient permissions."),
  },
};
