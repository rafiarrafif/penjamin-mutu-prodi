import type { OpenAPIV3 } from "openapi-types";
import {
  openApiErrorEnvelope,
  openApiJsonResponse,
  openApiSuccessEnvelope,
} from "../../../helper/openApiResponse";

const requirementSchema: OpenAPIV3.SchemaObject = {
  type: "object",
  required: [
    "code",
    "categoryCode",
    "name",
    "submissionType",
    "isActive",
    "createdAt",
    "updatedAt",
    "category",
  ],
  additionalProperties: false,
  properties: {
    code: { type: "string", maxLength: 64, example: "LECTURER_PROFILE" },
    categoryCode: {
      type: "string",
      maxLength: 64,
      example: "LECTURER_PROFILE",
    },
    name: {
      type: "string",
      maxLength: 500,
      example: "Lecturer and Academic Staff Profile",
    },
    submissionType: {
      type: "string",
      enum: ["DOCUMENT", "TABLE", "CATEGORY_RECORD"],
    },
    isActive: { type: "boolean", example: true },
    createdAt: { type: "string", format: "date-time" },
    updatedAt: { type: "string", format: "date-time" },
    category: {
      type: "object",
      required: ["code", "name", "sortOrder"],
      additionalProperties: false,
      properties: {
        code: { type: "string", maxLength: 64 },
        name: { type: "string", maxLength: 255 },
        sortOrder: { type: "integer" },
      },
    },
  },
};

export const getAllRequirementsDocumentation: OpenAPIV3.OperationObject = {
  summary: "List fixed Miniworld requirements",
  description:
    "Lists migration-seeded requirements. category_code and is_active are optional filters.",
  tags: ["Miniworld Requirements"],
  security: [{ bearerAuth: [] }],
  requestBody: {
    required: true,
    content: {
      "application/json": {
        schema: {
          type: "object",
          required: ["operationType"],
          additionalProperties: false,
          properties: {
            operationType: { type: "string", enum: ["READ"] },
            category_code: { type: "string", maxLength: 64 },
            is_active: { type: "boolean" },
          },
        },
      },
    },
  },
  responses: {
    200: openApiJsonResponse(
      openApiSuccessEnvelope(
        200,
        "Fixed requirement records.",
        requirementSchema,
      ),
      "Requirements retrieved.",
    ),
    400: openApiJsonResponse(openApiErrorEnvelope, "Invalid request."),
    401: openApiJsonResponse(openApiErrorEnvelope, "Authentication required."),
    403: openApiJsonResponse(openApiErrorEnvelope, "Insufficient permissions."),
  },
};
