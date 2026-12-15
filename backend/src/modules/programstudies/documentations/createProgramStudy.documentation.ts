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

export const createProgramStudyDocumentation: OpenAPIV3.OperationObject = {
  summary: "Create program study",
  tags: ["Program Studies"],
  security: [{ bearerAuth: [] }],
  requestBody: {
    required: true,
    content: {
      "application/json": {
        schema: {
          type: "object",
          required: ["operationType", "name", "slug", "level"],
          properties: {
            operationType: { type: "string", enum: ["CREATE"] },
            name: { type: "string", minLength: 1, maxLength: 255 },
            slug: { type: "string", minLength: 1, maxLength: 255 },
            sortname: { type: "string", maxLength: 255, nullable: true },
            level: { type: "string", minLength: 2, maxLength: 2 },
          },
        },
      },
    },
  },
  responses: {
    201: {
      description: "Program study created.",
      content: {
        "application/json": {
          schema: {
            type: "object",
            required: ["success", "status", "message", "data"],
            properties: {
              success: { type: "boolean", enum: [true] },
              status: { type: "integer", enum: [201] },
              message: { type: "object", required: ["title", "description"] },
              data: {
                type: "array",
                items: { type: "object", additionalProperties: true },
              },
            },
          },
        },
      },
    },
    400: {
      description: "Invalid request.",
      content: { "application/json": { schema: errorEnvelope } },
    },
    401: {
      description: "Authentication required.",
      content: { "application/json": { schema: errorEnvelope } },
    },
    403: {
      description: "Admin or director role required.",
      content: { "application/json": { schema: errorEnvelope } },
    },
    409: {
      description: "Slug already exists.",
      content: { "application/json": { schema: errorEnvelope } },
    },
  },
};
