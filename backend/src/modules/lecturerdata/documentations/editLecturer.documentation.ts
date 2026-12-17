import type { OpenAPIV3 } from "openapi-types";
import {
  openApiErrorEnvelope,
  openApiJsonResponse,
  openApiSuccessEnvelope,
} from "../../../helper/openApiResponse";
export const editLecturerDocumentation: OpenAPIV3.OperationObject = {
  summary: "Edit a lecturer profile",
  description:
    "Updates explicit lecturer fields; traceability scope fields remain unchanged.",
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
            operationType: { type: "string", enum: ["UPDATE"] },
            lecturer_id: { type: "string", format: "uuid" },
            nidn: { type: "string", maxLength: 32 },
            nip: { type: "string", maxLength: 32 },
            full_name: { type: "string", maxLength: 255 },
            employment_status: { type: "string", maxLength: 32 },
            highest_degree: { type: "string", maxLength: 32 },
            functional_position: { type: "string", maxLength: 64 },
            academic_field: { type: "string", maxLength: 255 },
          },
        },
      },
    },
  },
  responses: {
    200: openApiJsonResponse(
      openApiSuccessEnvelope(200, "The updated lecturer row.", {
        type: "object",
        additionalProperties: true,
      }),
      "Lecturer updated.",
    ),
    400: openApiJsonResponse(openApiErrorEnvelope, "Invalid request."),
    401: openApiJsonResponse(openApiErrorEnvelope, "Authentication required."),
    404: openApiJsonResponse(openApiErrorEnvelope, "Lecturer not found."),
    403: openApiJsonResponse(openApiErrorEnvelope, "Insufficient permissions."),
    409: openApiJsonResponse(
      openApiErrorEnvelope,
      "A uniqueness conflict exists.",
    ),
  },
};
