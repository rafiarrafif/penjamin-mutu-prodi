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
        required: ["code", "label"],
        properties: {
          code: { type: "string", maxLength: 32 },
          label: { type: "string", maxLength: 225 },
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

export const editFrequencyDocumentation: OpenAPIV3.OperationObject = {
  summary: "Edit frequency",
  tags: ["Documents"],
  security: [{ bearerAuth: [] }],
  requestBody: {
    required: true,
    content: {
      "application/json": {
        schema: {
          type: "object",
          required: ["operationType", "code", "label"],
          properties: {
            operationType: { type: "string", enum: ["UPDATE"] },
            code: { type: "string", maxLength: 32 },
            label: { type: "string", maxLength: 225 },
          },
        },
      },
    },
  },
  responses: {
    200: {
      description: "Frequency updated.",
      content: { "application/json": { schema: successEnvelope } },
    },
    400: {
      description: "The request body or update values are invalid.",
      content: { "application/json": { schema: errorEnvelope } },
    },
    401: {
      description: "A valid signed JWT and active session are required.",
      content: { "application/json": { schema: errorEnvelope } },
    },
    403: {
      description: "Only an admin or director may edit frequencies.",
      content: { "application/json": { schema: errorEnvelope } },
    },
    404: {
      description: "Frequency not found.",
      content: { "application/json": { schema: errorEnvelope } },
    },
    409: {
      description: "The frequency update conflicts with an existing record.",
      content: { "application/json": { schema: errorEnvelope } },
    },
    500: {
      description: "An unexpected server error occurred.",
      content: { "application/json": { schema: errorEnvelope } },
    },
  },
};
