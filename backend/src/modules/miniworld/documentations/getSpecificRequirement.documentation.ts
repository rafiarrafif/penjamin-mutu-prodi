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
        code: { type: "string", maxLength: 64, example: "LECTURER_PROFILE" },
        name: {
          type: "string",
          maxLength: 255,
          example: "Lecturer and Academic Staff Data",
        },
        sortOrder: { type: "integer", example: 1 },
      },
    },
  },
};

export const getSpecificRequirementDocumentation: OpenAPIV3.OperationObject = {
  summary: "Retrieve a fixed Miniworld requirement",
  description: "Returns one fixed requirement and its fixed category.",
  tags: ["Miniworld Requirements"],
  security: [{ bearerAuth: [] }],
  requestBody: {
    required: true,
    content: {
      "application/json": {
        schema: {
          type: "object",
          required: ["operationType", "requirement_code"],
          additionalProperties: false,
          properties: {
            operationType: { type: "string", enum: ["READ"] },
            requirement_code: {
              type: "string",
              maxLength: 64,
              example: "LECTURER_PROFILE",
            },
          },
        },
      },
    },
  },
  responses: {
    200: openApiJsonResponse(
      openApiSuccessEnvelope(
        200,
        "The requested fixed requirement.",
        requirementSchema,
      ),
      "Requirement retrieved.",
    ),
    400: openApiJsonResponse(openApiErrorEnvelope, "Invalid request."),
    401: openApiJsonResponse(openApiErrorEnvelope, "Authentication required."),
    404: openApiJsonResponse(openApiErrorEnvelope, "Requirement not found."),
    403: openApiJsonResponse(openApiErrorEnvelope, "Insufficient permissions."),
  },
};
