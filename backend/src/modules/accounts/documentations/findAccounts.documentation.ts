import type { OpenAPIV3 } from "openapi-types";

const errorEnvelope: OpenAPIV3.SchemaObject = {
  type: "object",
  required: ["success", "status", "message", "errors"],
  properties: {
    success: { type: "boolean", enum: [false] },
    status: { type: "integer" },
    message: {
      type: "object",
      required: ["title", "description"],
      properties: {
        title: { type: "string" },
        description: { type: "string" },
      },
    },
    errors: {
      type: "array",
      items: { type: "object", additionalProperties: true },
    },
  },
};

export const findAccountsDocumentation: OpenAPIV3.OperationObject = {
  summary: "Search accounts",
  description:
    "Search active accounts by email address, full name, or NIP with page-based pagination. An empty search string returns all active accounts.",
  tags: ["Accounts"],
  security: [{ bearerAuth: [] }],
  requestBody: {
    required: true,
    content: {
      "application/json": {
        schema: {
          type: "object",
          required: ["operationType", "search"],
          properties: {
            operationType: { type: "string", enum: ["READ"] },
            search: { type: "string", maxLength: 255 },
            page: { type: "string", maxLength: 255, default: "1" },
            limit: { type: "integer", minimum: 1, default: 50 },
          },
        },
      },
    },
  },
  responses: {
    200: {
      description: "Matching active accounts retrieved.",
      content: {
        "application/json": {
          schema: {
            type: "object",
            required: ["success", "status", "message", "data"],
            properties: {
              success: { type: "boolean", enum: [true] },
              status: { type: "integer", enum: [200] },
              message: {
                type: "object",
                required: ["title", "description"],
                properties: {
                  title: { type: "string" },
                  description: { type: "string" },
                },
              },
              data: {
                type: "array",
                description: "Matching Account database records from Prisma.",
                items: { type: "object", additionalProperties: true },
              },
            },
          },
        },
      },
    },
    400: {
      description: "Search or pagination input is invalid.",
      content: { "application/json": { schema: errorEnvelope } },
    },
    401: {
      description: "Authentication is required.",
      content: { "application/json": { schema: errorEnvelope } },
    },
  },
};
