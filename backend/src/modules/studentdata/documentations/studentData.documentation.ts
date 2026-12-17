import type { OpenAPIV3 } from "openapi-types";
import {
  openApiErrorEnvelope,
  openApiJsonResponse,
  openApiSuccessEnvelope,
} from "../../../helper/openApiResponse";
export const studentCohortsDocumentation: OpenAPIV3.OperationObject = {
  summary: "Manage cohort records",
  description:
    "READ lists cohorts; CREATE creates an explicit cohort with counts and Miniworld traceability fields.",
  tags: ["Miniworld - Student Data"],
  security: [{ bearerAuth: [] }],
  requestBody: {
    required: true,
    content: {
      "application/json": {
        schema: {
          type: "object",
          required: ["operationType"],
          properties: {
            operationType: { type: "string", enum: ["READ", "CREATE"] },
            year: { type: "integer" },
            accepted_count: { type: "integer" },
            graduate_count: { type: "integer" },
            timely_graduate_count: { type: "integer" },
            withdrawn_count: { type: "integer" },
            program_study_id: { type: "string", format: "uuid" },
            period_id: { type: "string", format: "uuid" },
            source_submission_id: { type: "string", format: "uuid" },
          },
        },
      },
    },
  },
  responses: {
    200: openApiJsonResponse(
      openApiSuccessEnvelope(200, "Cohort or creation confirmation records.", {
        type: "object",
        additionalProperties: true,
      }),
      "Cohort operation succeeded.",
    ),
    201: openApiJsonResponse(
      openApiSuccessEnvelope(201, "The created cohort.", {
        type: "object",
        additionalProperties: true,
      }),
      "Cohort created.",
    ),
    400: openApiJsonResponse(openApiErrorEnvelope, "Invalid request."),
    401: openApiJsonResponse(openApiErrorEnvelope, "Authentication required."),
    403: openApiJsonResponse(openApiErrorEnvelope, "Insufficient permissions."),
    409: openApiJsonResponse(
      openApiErrorEnvelope,
      "Business-key or uniqueness conflict.",
    ),
  },
};
export const studentOutcomesDocumentation: OpenAPIV3.OperationObject = {
  summary: "Manage student outcome records",
  description:
    "READ lists outcomes; CREATE creates an explicit student outcome record.",
  tags: ["Miniworld - Student Data"],
  security: [{ bearerAuth: [] }],
  requestBody: {
    required: true,
    content: {
      "application/json": {
        schema: {
          type: "object",
          required: ["operationType"],
          properties: {
            operationType: { type: "string", enum: ["READ", "CREATE"] },
            cohort_year: { type: "integer" },
            status: { type: "string", maxLength: 32 },
            waiting_days: { type: "integer", nullable: true },
            suitability_score: {
              type: "number",
              format: "double",
              nullable: true,
            },
            program_study_id: { type: "string", format: "uuid" },
            period_id: { type: "string", format: "uuid" },
            source_submission_id: { type: "string", format: "uuid" },
          },
        },
      },
    },
  },
  responses: {
    200: openApiJsonResponse(
      openApiSuccessEnvelope(200, "Student outcome records.", {
        type: "object",
        additionalProperties: true,
      }),
      "Outcome operation succeeded.",
    ),
    201: openApiJsonResponse(
      openApiSuccessEnvelope(201, "The created outcome.", {
        type: "object",
        additionalProperties: true,
      }),
      "Outcome created.",
    ),
    400: openApiJsonResponse(openApiErrorEnvelope, "Invalid request."),
    401: openApiJsonResponse(openApiErrorEnvelope, "Authentication required."),
    403: openApiJsonResponse(openApiErrorEnvelope, "Insufficient permissions."),
    409: openApiJsonResponse(openApiErrorEnvelope, "Uniqueness conflict."),
  },
};
