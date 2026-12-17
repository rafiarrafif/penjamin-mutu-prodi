import type { OpenAPIV3 } from "openapi-types";
import {
  openApiErrorEnvelope,
  openApiJsonResponse,
  openApiSuccessEnvelope,
} from "../../../helper/openApiResponse";

export const getAllCategoriesDocumentation: OpenAPIV3.OperationObject = {
  summary: "List fixed Miniworld categories",
  description:
    "Returns exactly the seven fixed Miniworld categories ordered by sortOrder. Category definitions cannot be created or modified through this API.",
  tags: ["Miniworld Categories"],
  security: [{ bearerAuth: [] }],
  requestBody: {
    required: true,
    content: {
      "application/json": {
        schema: {
          type: "object",
          required: ["operationType"],
          additionalProperties: false,
          properties: { operationType: { type: "string", enum: ["READ"] } },
        },
      },
    },
  },
  responses: {
    200: openApiJsonResponse(
      openApiSuccessEnvelope(
        200,
        "Fixed category records, each with its active requirements.",
        {
          type: "object",
          required: ["code", "name", "sortOrder", "requirements"],
          additionalProperties: false,
          properties: {
            code: {
              type: "string",
              maxLength: 64,
              description: "Fixed category code.",
              example: "LECTURER_PROFILE",
            },
            name: {
              type: "string",
              maxLength: 255,
              description: "Approved fixed category label.",
              example: "Lecturer and Academic Staff Data",
            },
            sortOrder: {
              type: "integer",
              description: "Display position of the fixed category.",
              example: 1,
            },
            requirements: {
              type: "array",
              description:
                "Active fixed requirements belonging to this category.",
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
                  code: {
                    type: "string",
                    maxLength: 64,
                    example: "LECTURER_PROFILE",
                  },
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
        },
      ),
      "Categories retrieved.",
    ),
    400: openApiJsonResponse(
      openApiErrorEnvelope,
      "Invalid operationType or request body.",
    ),
    401: openApiJsonResponse(openApiErrorEnvelope, "Authentication required."),
    403: openApiJsonResponse(openApiErrorEnvelope, "Insufficient permissions."),
  },
};
