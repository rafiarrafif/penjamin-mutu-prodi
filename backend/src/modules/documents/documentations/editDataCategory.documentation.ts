import type { OpenAPIV3 } from "openapi-types";

const successEnvelope: OpenAPIV3.SchemaObject = {
  type: "object",
  required: ["success", "status", "message", "data"],
  properties: {
    success: { type: "boolean", enum: [true] },
    status: { type: "integer" },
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
      items: {
        type: "object",
        required: ["id", "slug", "name", "createdAt", "updatedAt", "deletedAt"],
        properties: {
          id: { type: "string", format: "uuid" },
          slug: { type: "string", maxLength: 255 },
          name: { type: "string", maxLength: 255 },
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" },
          deletedAt: { type: "string", format: "date-time", nullable: true },
        },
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
    errors: {
      type: "array",
      items: { type: "object", additionalProperties: true },
    },
  },
};

export const editDataCategoryDocumentation: OpenAPIV3.OperationObject = {
  summary: "Edit a data category",
  tags: ["Documents"],
  security: [{ bearerAuth: [] }],
  requestBody: {
    required: true,
    content: {
      "application/json": {
        schema: {
          type: "object",
          required: ["operationType", "category_id", "name"],
          properties: {
            operationType: { type: "string", enum: ["UPDATE"] },
            category_id: { type: "string" },
            name: { type: "string", maxLength: 255 },
          },
        },
      },
    },
  },
  responses: {
    200: {
      description: "Data category updated.",
      content: { "application/json": { schema: successEnvelope } },
    },
    401: {
      description: "Authentication required.",
      content: { "application/json": { schema: errorEnvelope } },
    },
    403: {
      description: "Admin role or higher required.",
      content: { "application/json": { schema: errorEnvelope } },
    },
    404: {
      description: "Data category not found.",
      content: { "application/json": { schema: errorEnvelope } },
    },
    400: {
      description: "The request body or update values are invalid.",
      content: { "application/json": { schema: errorEnvelope } },
    },
    409: {
      description: "The category update conflicts with an existing record.",
      content: { "application/json": { schema: errorEnvelope } },
    },
    500: {
      description: "An unexpected server error occurred.",
      content: { "application/json": { schema: errorEnvelope } },
    },
  },
};
