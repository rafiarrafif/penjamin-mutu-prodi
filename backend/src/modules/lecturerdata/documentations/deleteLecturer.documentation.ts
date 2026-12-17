import type { OpenAPIV3 } from "openapi-types";
import {
  openApiErrorEnvelope,
  openApiJsonResponse,
  openApiSuccessEnvelope,
} from "../../../helper/openApiResponse";
export const deleteLecturerDocumentation: OpenAPIV3.OperationObject = {
  summary: "Soft-delete a lecturer profile",
  description:
    "Marks one lecturer row deleted while preserving audit and submission lineage.",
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
            operationType: { type: "string", enum: ["DELETE"] },
            lecturer_id: { type: "string", format: "uuid" },
          },
        },
      },
    },
  },
  responses: {
    200: openApiJsonResponse(
      openApiSuccessEnvelope(200, "Deletion confirmation.", {
        type: "object",
        required: ["lecturer_id", "deleted"],
        properties: {
          lecturer_id: { type: "string", format: "uuid" },
          deleted: { type: "boolean", enum: [true] },
        },
      }),
      "Lecturer deleted.",
    ),
    400: openApiJsonResponse(openApiErrorEnvelope, "Invalid request."),
    401: openApiJsonResponse(openApiErrorEnvelope, "Authentication required."),
    404: openApiJsonResponse(openApiErrorEnvelope, "Lecturer not found."),
    403: openApiJsonResponse(
      openApiErrorEnvelope,
      "Admin or director role required.",
    ),
  },
};
