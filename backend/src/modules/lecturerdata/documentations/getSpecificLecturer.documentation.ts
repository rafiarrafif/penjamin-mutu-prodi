import type { OpenAPIV3 } from "openapi-types";
import {
  openApiErrorEnvelope,
  openApiJsonResponse,
  openApiSuccessEnvelope,
} from "../../../helper/openApiResponse";
export const getSpecificLecturerDocumentation: OpenAPIV3.OperationObject = {
  summary: "Retrieve a lecturer profile",
  description: "Returns one active lecturer row.",
  tags: ["Miniworld - Lecturers"],
  security: [{ bearerAuth: [] }],
  requestBody: {
    required: true,
    content: {
      "application/json": {
        schema: {
          type: "object",
          required: ["operationType", "lecturer_id"],
          properties: {
            operationType: { type: "string", enum: ["READ"] },
            lecturer_id: { type: "string", format: "uuid" },
          },
        },
      },
    },
  },
  responses: {
    200: openApiJsonResponse(
      openApiSuccessEnvelope(200, "The lecturer row.", {
        type: "object",
        additionalProperties: true,
      }),
      "Lecturer retrieved.",
    ),
    400: openApiJsonResponse(openApiErrorEnvelope, "Invalid request."),
    401: openApiJsonResponse(openApiErrorEnvelope, "Authentication required."),
    404: openApiJsonResponse(openApiErrorEnvelope, "Lecturer not found."),
    403: openApiJsonResponse(openApiErrorEnvelope, "Insufficient permissions."),
  },
};
