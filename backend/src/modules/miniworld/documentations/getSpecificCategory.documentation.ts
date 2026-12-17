import type { OpenAPIV3 } from "openapi-types";
import {
  openApiErrorEnvelope,
  openApiJsonResponse,
  openApiSuccessEnvelope,
} from "../../../helper/openApiResponse";

const categorySchema: OpenAPIV3.SchemaObject = {
  type: "object",
  required: ["code", "name", "sortOrder", "requirements"],
  additionalProperties: false,
  properties: {
    code: { type: "string", maxLength: 64, example: "LECTURER_PROFILE" },
    name: {
      type: "string",
      maxLength: 255,
      example: "Lecturer and Academic Staff Data",
    },
    sortOrder: { type: "integer", example: 1 },
    requirements: {
      type: "array",
      items: {
        type: "object",
        required: [
          "code",
          "categoryCode",
          "name",
          "submissionType",
          "isActive",
          "createdAt",
          "updatedAt",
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
        },
      },
    },
  },
};

export const getSpecificCategoryDocumentation: OpenAPIV3.OperationObject = {
  summary: "Retrieve a fixed Miniworld category",
  description:
    "Returns one fixed category and all of its fixed requirement records.",
  tags: ["Miniworld Categories"],
  security: [{ bearerAuth: [] }],
  requestBody: {
    required: true,
    content: {
      "application/json": {
        schema: {
          type: "object",
          required: ["operationType", "category_code"],
          additionalProperties: false,
          properties: {
            operationType: { type: "string", enum: ["READ"] },
            category_code: {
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
      openApiSuccessEnvelope(200, "The requested category.", categorySchema),
      "Category retrieved.",
    ),
    400: openApiJsonResponse(openApiErrorEnvelope, "Invalid request."),
    401: openApiJsonResponse(openApiErrorEnvelope, "Authentication required."),
    404: openApiJsonResponse(openApiErrorEnvelope, "Category not found."),
    403: openApiJsonResponse(openApiErrorEnvelope, "Insufficient permissions."),
  },
};
