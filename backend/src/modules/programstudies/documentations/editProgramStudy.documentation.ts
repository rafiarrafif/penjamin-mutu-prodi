import type { OpenAPIV3 } from "openapi-types";
const errorEnvelope: OpenAPIV3.SchemaObject = {
  type: "object",
  required: ["success", "status", "message", "errors"],
  properties: {
    success: { type: "boolean", enum: [false] },
    status: { type: "integer" },
    message: { type: "object", required: ["title", "description"] },
    errors: {
      type: "array",
      items: { type: "object", additionalProperties: true },
    },
  },
};
export const editProgramStudyDocumentation: OpenAPIV3.OperationObject = {
  summary: "Edit program study",
  tags: ["Program Studies"],
  security: [{ bearerAuth: [] }],
  requestBody: {
    required: true,
    content: {
      "application/json": {
        schema: {
          type: "object",
          required: ["operationType", "program_study_id"],
          properties: {
            operationType: { type: "string", enum: ["UPDATE"] },
            program_study_id: { type: "string", format: "uuid" },
            name: { type: "string", maxLength: 255 },
            slug: { type: "string", maxLength: 255 },
            sortname: { type: "string", maxLength: 255, nullable: true },
            level: { type: "string", minLength: 2, maxLength: 2 },
          },
        },
      },
    },
  },
  responses: {
    200: {
      description: "Program study updated.",
      content: {
        "application/json": {
          schema: {
            type: "object",
            required: ["success", "status", "message", "data"],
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
    404: {
      description: "Program study not found.",
      content: { "application/json": { schema: errorEnvelope } },
    },
    409: {
      description: "Slug already exists.",
      content: { "application/json": { schema: errorEnvelope } },
    },
  },
};
