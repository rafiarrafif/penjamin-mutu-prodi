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
        required: [
          "id",
          "dataCategoryId",
          "frequencyCode",
          "name",
          "createdAt",
          "updatedAt",
          "deletedAt",
        ],
        properties: {
          id: { type: "string", format: "uuid" },
          dataCategoryId: { type: "string", format: "uuid" },
          frequencyCode: { type: "string", maxLength: 32 },
          name: { type: "string", maxLength: 500 },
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

export const editRequirementDocumentation: OpenAPIV3.OperationObject = {
  summary: "Edit data requirement",
  tags: ["Documents"],
  security: [{ bearerAuth: [] }],
  requestBody: {
    required: true,
    content: {
      "application/json": {
        schema: {
          type: "object",
          required: ["operationType", "requirement_id"],
          properties: {
            operationType: { type: "string", enum: ["UPDATE"] },
            requirement_id: { type: "string", format: "uuid" },
            category_id: { type: "string", format: "uuid" },
            frequency_code: { type: "string" },
            name: { type: "string", maxLength: 500 },
          },
        },
      },
    },
  },
  responses: {
    200: {
      description: "Requirement updated.",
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
      description: "Only an admin or director may edit requirements.",
      content: { "application/json": { schema: errorEnvelope } },
    },
    404: {
      description: "Requirement, category, or frequency not found.",
      content: { "application/json": { schema: errorEnvelope } },
    },
    409: {
      description: "Frequency change conflicts with submissions.",
      content: { "application/json": { schema: errorEnvelope } },
    },
    500: {
      description: "An unexpected server error occurred.",
      content: { "application/json": { schema: errorEnvelope } },
    },
  },
};
