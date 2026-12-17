import type { OpenAPIV3 } from "openapi-types";
import {
  openApiErrorEnvelope,
  openApiJsonResponse,
  openApiSuccessEnvelope,
} from "../../../helper/openApiResponse";
export const createLecturerDocumentation: OpenAPIV3.OperationObject = {
  summary: "Create a lecturer profile",
  description:
    "Creates an explicit lecturer identity row linked to a program study, period, and source submission.",
  tags: ["Miniworld - Lecturers"],
  security: [{ bearerAuth: [] }],
  requestBody: {
    required: true,
    content: {
      "application/json": {
        schema: {
          type: "object",
          required: [
            "operationType",
            "full_name",
            "employment_status",
            "program_study_id",
            "period_id",
            "source_submission_id",
          ],
          properties: {
            operationType: { type: "string", enum: ["CREATE"] },
            nidn: { type: "string", nullable: true, maxLength: 32 },
            nip: { type: "string", nullable: true, maxLength: 32 },
            full_name: { type: "string", maxLength: 255 },
            employment_status: { type: "string", maxLength: 32 },
            highest_degree: { type: "string", maxLength: 32 },
            functional_position: { type: "string", maxLength: 64 },
            academic_field: { type: "string", maxLength: 255 },
            program_study_id: { type: "string", format: "uuid" },
            period_id: { type: "string", format: "uuid" },
            source_submission_id: { type: "string", format: "uuid" },
          },
        },
      },
    },
  },
  responses: {
    201: openApiJsonResponse(
      openApiSuccessEnvelope(201, "The created lecturer row.", {
        type: "object",
        additionalProperties: true,
      }),
      "Lecturer created.",
    ),
    400: openApiJsonResponse(openApiErrorEnvelope, "Invalid request."),
    401: openApiJsonResponse(openApiErrorEnvelope, "Authentication required."),
    403: openApiJsonResponse(
      openApiErrorEnvelope,
      "Admin or director role required.",
    ),
    409: openApiJsonResponse(
      openApiErrorEnvelope,
      "A uniqueness conflict exists.",
    ),
  },
};
