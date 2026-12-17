import type { OpenAPIV3 } from "openapi-types";
import {
  openApiErrorEnvelope,
  openApiJsonResponse,
  openApiSuccessEnvelope,
} from "../../../helper/openApiResponse";
export const createSubmissionDocumentation: OpenAPIV3.OperationObject = {
  summary: "Create a Miniworld submission",
  description:
    "Creates a document, table, or category-record submission tied to a fixed category, fixed requirement, active program study, and period.",
  tags: ["Miniworld Submissions"],
  security: [{ bearerAuth: [] }],
  requestBody: {
    required: true,
    content: {
      "application/json": {
        schema: {
          type: "object",
          required: [
            "operationType",
            "program_study_id",
            "period_id",
            "category_code",
            "requirement_code",
            "submission_type",
          ],
          properties: {
            operationType: { type: "string", enum: ["CREATE"] },
            program_study_id: { type: "string", format: "uuid" },
            period_id: { type: "string", format: "uuid" },
            category_code: { type: "string", maxLength: 64 },
            requirement_code: { type: "string", maxLength: 64 },
            submission_type: {
              type: "string",
              enum: ["DOCUMENT", "TABLE", "CATEGORY_RECORD"],
            },
            proof_link: { type: "string", maxLength: 255 },
            is_public: { type: "boolean" },
          },
        },
      },
    },
  },
  responses: {
    201: openApiJsonResponse(
      openApiSuccessEnvelope(201, "The created submission.", {
        type: "object",
        additionalProperties: true,
      }),
      "Submission created.",
    ),
    400: openApiJsonResponse(openApiErrorEnvelope, "Invalid request."),
    401: openApiJsonResponse(openApiErrorEnvelope, "Authentication required."),
    404: openApiJsonResponse(
      openApiErrorEnvelope,
      "Program study, period, category, or requirement not found.",
    ),
    409: openApiJsonResponse(
      openApiErrorEnvelope,
      "Submission scope or submission type conflict.",
    ),
    403: openApiJsonResponse(openApiErrorEnvelope, "Insufficient permissions."),
  },
};
export const listSubmissionDocumentation: OpenAPIV3.OperationObject = {
  summary: "List Miniworld submissions",
  description:
    "Lists submissions with fixed category, requirement, program-study, period, status, and visibility filters.",
  tags: ["Miniworld Submissions"],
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
            category_code: { type: "string", maxLength: 64 },
            requirement_code: { type: "string", maxLength: 64 },
            status: {
              type: "string",
              enum: ["hold", "accept", "reject", "revision"],
            },
          },
        },
      },
    },
  },
  responses: {
    200: openApiJsonResponse(
      openApiSuccessEnvelope(200, "Visible submission records.", {
        type: "object",
        additionalProperties: true,
      }),
      "Submissions retrieved.",
    ),
    400: openApiJsonResponse(openApiErrorEnvelope, "Invalid request."),
    401: openApiJsonResponse(openApiErrorEnvelope, "Authentication required."),
    403: openApiJsonResponse(openApiErrorEnvelope, "Insufficient permissions."),
  },
};
