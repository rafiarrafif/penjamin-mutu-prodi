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
export const purgeProgramStudyDocumentation: OpenAPIV3.OperationObject = {
  summary: "Purge soft-deleted program study",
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
            operationType: { type: "string", enum: ["DELETE"] },
            program_study_id: { type: "string", format: "uuid" },
          },
        },
      },
    },
  },
  responses: {
    200: {
      description: "Program study permanently deleted.",
      content: {
        "application/json": {
          schema: { type: "object", additionalProperties: true },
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
      description: "Director role required.",
      content: { "application/json": { schema: errorEnvelope } },
    },
    404: {
      description: "Program study is missing or not soft-deleted.",
      content: { "application/json": { schema: errorEnvelope } },
    },
    409: {
      description: "Program study has submissions.",
      content: { "application/json": { schema: errorEnvelope } },
    },
  },
};
