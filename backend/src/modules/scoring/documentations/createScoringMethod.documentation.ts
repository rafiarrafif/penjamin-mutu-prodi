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
      items: { type: "object", additionalProperties: true },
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

export const createScoringMethodDocumentation: OpenAPIV3.OperationObject = {
  summary: "Create scoring method",
  tags: ["Scoring"],
  security: [{ bearerAuth: [] }],
  requestBody: {
    required: true,
    content: {
      "application/json": {
        schema: {
          type: "object",
          required: [
            "operationType",
            "data_requirements_objective",
            "name",
            "formula",
          ],
          properties: {
            operationType: { type: "string", enum: ["CREATE"] },
            data_requirements_objective: { type: "string" },
            name: { type: "string", maxLength: 255 },
            formula: { type: "string", maxLength: 2000 },
            success_rate: { type: "number", nullable: true },
            description: { type: "string", nullable: true, maxLength: 255 },
          },
        },
      },
    },
  },
  responses: {
    200: {
      description: "Method created.",
      content: { "application/json": { schema: successEnvelope } },
    },
    400: {
      description: "Formula or validation error.",
      content: { "application/json": { schema: errorEnvelope } },
    },
    401: {
      description: "A valid signed JWT and active session are required.",
      content: { "application/json": { schema: errorEnvelope } },
    },
    403: {
      description: "Forbidden lecturer.",
      content: { "application/json": { schema: errorEnvelope } },
    },
    404: {
      description: "Requirement not found.",
      content: { "application/json": { schema: errorEnvelope } },
    },
    409: {
      description: "Template missing.",
      content: { "application/json": { schema: errorEnvelope } },
    },
    500: {
      description: "An unexpected server error occurred.",
      content: { "application/json": { schema: errorEnvelope } },
    },
  },
};
