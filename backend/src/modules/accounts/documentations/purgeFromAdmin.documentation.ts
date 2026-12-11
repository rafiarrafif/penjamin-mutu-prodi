import type { OpenAPIV3 } from "openapi-types";

const successEnvelope: OpenAPIV3.SchemaObject = {
  type: "object",
  required: ["success", "status", "message"],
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
  },
};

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
    errors: { type: "array", items: { type: "object" } },
  },
};

export const purgeFromAdminDocumentation: OpenAPIV3.OperationObject = {
  summary: "Purge a deleted account",
  description:
    "Permanently removes an already soft-deleted account and its dependent personal records. Accounts that created departments cannot be purged until those department references are resolved.",
  tags: ["Accounts"],
  security: [{ bearerAuth: [] }],
  requestBody: {
    required: true,
    content: {
      "application/json": {
        schema: {
          type: "object",
          required: ["operationType", "account_id"],
          properties: {
            operationType: { type: "string", enum: ["DELETE"] },
            account_id: { type: "string", format: "uuid" },
          },
        },
      },
    },
  },
  responses: {
    200: {
      description: "The deleted account was permanently purged.",
      content: { "application/json": { schema: successEnvelope } },
    },
    400: {
      description: "The request body is invalid.",
      content: { "application/json": { schema: errorEnvelope } },
    },
    401: {
      description: "A valid signed JWT and active session are required.",
      content: { "application/json": { schema: errorEnvelope } },
    },
    403: {
      description: "The account cannot purge itself.",
      content: { "application/json": { schema: errorEnvelope } },
    },
    404: {
      description: "The account does not exist or is not soft-deleted.",
      content: { "application/json": { schema: errorEnvelope } },
    },
    409: {
      description:
        "The account still owns department records that prevent safe purging.",
      content: { "application/json": { schema: errorEnvelope } },
    },
  },
};
